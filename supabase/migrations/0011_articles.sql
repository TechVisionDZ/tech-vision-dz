-- ============================================================================
-- 0011_articles.sql
--
-- Core content tables: articles (language-independent state/metadata) and
-- article_translations (per-locale content and SEO).
--
-- Publication rules (database-level):
--   * published_at  = the ACTUAL time an article went live (set when it
--                     transitions to 'published').
--   * scheduled_for = a REQUESTED future publication time, only meaningful
--                     while the article is a queued draft.
--
-- Scheduling future-check is done with a BEFORE trigger (validate_article_
-- scheduling), NOT a CHECK constraint with now(), because CHECK constraints
-- must be immutable and the semantics belong in a trigger.
--
-- Arabic is the required primary translation: an article cannot be PUBLISHED
-- unless an 'ar' article_translations row exists. FR/EN are never required.
--
-- ORDER NOTE: both tables are created before any function/policy that
-- references them, because PostgreSQL validates function bodies and policy
-- expressions at creation time.
-- ============================================================================

-- ============================================================================
-- articles
-- ============================================================================
create table if not exists public.articles (
    id                   uuid primary key default gen_random_uuid(),
    status               text not null default 'draft',
    author_id            uuid not null references public.authors (id) on delete restrict,
    category_id          uuid references public.categories (id) on delete set null,
    featured             boolean not null default false,
    published_at         timestamptz,
    scheduled_for        timestamptz,
    reading_time_minutes integer,
    created_at           timestamptz not null default now(),
    updated_at           timestamptz not null default now(),

    constraint articles_status_check          check (status in ('draft', 'published', 'archived')),
    -- published/archived articles must have an actual publication timestamp;
    -- drafts must not yet have one.
    constraint articles_published_requires_ts check (status = 'draft' or published_at is not null)
);

comment on column public.articles.published_at is
    'Actual time the article went live. Set at the moment status becomes published.';
comment on column public.articles.scheduled_for is
    'Requested future publication time; only valid while the article is a queued draft. '
    'Must be in the future (enforced by a trigger). A scheduler flips status to published '
    'and stamps published_at when the time is reached.';

-- Public feed is the hottest query: published, newest first.
create index if not exists articles_status_published_at_idx
    on public.articles (status, published_at desc);

-- Common filtering paths.
create index if not exists articles_author_id_idx   on public.articles (author_id);
create index if not exists articles_category_id_idx on public.articles (category_id);

-- Partial index for the "featured" carousel (published + featured only).
create index if not exists articles_featured_published_idx
    on public.articles (featured, published_at desc)
    where status = 'published';

create trigger trg_articles_updated_at
    before update on public.articles
    for each row execute function public.set_updated_at();

-- ============================================================================
-- article_translations
-- ============================================================================
create table if not exists public.article_translations (
    article_id       uuid not null references public.articles (id) on delete cascade,
    language_code    text not null references public.languages (code) on delete cascade,
    title            text not null,
    slug             text not null,
    excerpt          text,
    body             text,
    seo_title        text,
    meta_description text,
    keywords         text,
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now(),

    primary key (article_id, language_code),

    -- Public URL slug unique within each language.
    constraint article_translations_language_slug_unique unique (language_code, slug)
);

create index if not exists article_translations_article_id_idx
    on public.article_translations (article_id);

create trigger trg_article_translations_updated_at
    before update on public.article_translations
    for each row execute function public.set_updated_at();

-- ============================================================================
-- Scheduling validation (trigger-based, not CHECK + now())
--
-- NOTE (publishing flow): when the scheduler publishes a queued article whose
-- scheduled_for has arrived, it MUST clear scheduled_for (set to NULL) in the
-- same UPDATE that flips status to published. Otherwise the still-past
-- scheduled_for value would be rejected by this trigger on the publish UPDATE.
-- ============================================================================
create or replace function public.validate_article_scheduling()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.scheduled_for is not null and new.scheduled_for <= now() then
        raise exception 'scheduled_for must be in the future (got %).', new.scheduled_for;
    end if;
    return new;
end;
$$;

create trigger trg_articles_validate_scheduling
    before insert or update on public.articles
    for each row execute function public.validate_article_scheduling();

-- ============================================================================
-- Publication rules (status transitions + Arabic requirement)
-- ============================================================================
create or replace function public.enforce_article_publish_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    -- An article can never be inserted directly as published: on INSERT no
    -- translations exist yet, so the Arabic requirement could not be met.
    if tg_op = 'INSERT' and new.status = 'published' then
        raise exception 'An article cannot be created in the published state; publish it after adding translations.';
    end if;

    -- Arabic primary translation is required for publishing (enforced at DB
    -- level, not application logic alone). FR/EN are never required.
    if new.status = 'published'
       and not exists (
           select 1
           from public.article_translations t
           where t.article_id = new.id
             and t.language_code = 'ar'
       ) then
        raise exception 'Cannot publish an article without an Arabic (ar) translation.';
    end if;

    -- Record the ACTUAL publication timestamp when the article goes live.
    if new.status = 'published' and new.published_at is null then
        new.published_at := now();
    end if;

    return new;
end;
$$;

create trigger trg_articles_publish_rules
    before insert or update on public.articles
    for each row execute function public.enforce_article_publish_rules();

-- ============================================================================
-- is_author_of() helper (articles now exists)
-- ============================================================================
create or replace function public.is_author_of(p_article_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.articles art
        join public.authors a on a.id = art.author_id
        where art.id = p_article_id
          and a.profile_id = auth.uid()
    );
$$;

revoke all on function public.is_author_of(uuid) from public;
grant execute on function public.is_author_of(uuid) to authenticated;

-- ============================================================================
-- Protect the Arabic translation of a published article
-- ============================================================================
create or replace function public.protect_article_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.language_code = 'ar'
       and exists (
           select 1
           from public.articles a
           where a.id = old.article_id
             and a.status = 'published'
       ) then
        raise exception 'Cannot delete the Arabic (ar) translation of a published article.';
    end if;
    return old;
end;
$$;

create trigger trg_article_translations_protect_ar
    before delete on public.article_translations
    for each row execute function public.protect_article_ar_translation();

-- ============================================================================
-- RLS: articles
-- ============================================================================
alter table public.articles enable row level security;

-- Public: only published articles.
create policy "articles_select_public" on public.articles
    for select
    to anon, authenticated
    using (status = 'published');

-- Admin: full visibility.
create policy "articles_select_admin" on public.articles
    for select
    to authenticated
    using (public.is_admin());

-- Author: sees their own articles including drafts and archived.
create policy "articles_select_author_own" on public.articles
    for select
    to authenticated
    using (public.is_author_of(id));

-- Insert: admins freely; authors only create under their own identity.
create policy "articles_insert_author" on public.articles
    for insert
    to authenticated
    with check (
        public.is_admin()
        or (public.is_author() and author_id = public.current_author_id())
    );

-- Update: authors may edit their own drafts only; admins may update anything.
create policy "articles_update_author" on public.articles
    for update
    to authenticated
    using (public.is_author_of(id) and status = 'draft')
    with check (public.is_author_of(id) and status = 'draft');

create policy "articles_update_admin" on public.articles
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

-- Delete: authors may delete their own drafts; admins may delete anything.
create policy "articles_delete_author" on public.articles
    for delete
    to authenticated
    using (public.is_author_of(id) and status = 'draft');

create policy "articles_delete_admin" on public.articles
    for delete
    to authenticated
    using (public.is_admin());

-- ============================================================================
-- RLS: article_translations
-- ============================================================================
alter table public.article_translations enable row level security;

-- Public: translations only for published articles (mirrors article policy so
-- draft translation content is never exposed).
create policy "article_translations_select_public" on public.article_translations
    for select
    to anon, authenticated
    using (
        exists (
            select 1
            from public.articles a
            where a.id = article_id
              and a.status = 'published'
        )
    );

-- Author: read/write translations of their own articles while still drafts.
-- Authors may add ANY language translation for their own article; the Arabic
-- requirement only gates PUBLICATION (enforced by the publish trigger), and
-- authors cannot publish here — that is an admin/scheduler action.
create policy "article_translations_select_author_own" on public.article_translations
    for select
    to authenticated
    using (public.is_author_of(article_id));

create policy "article_translations_insert_author" on public.article_translations
    for insert
    to authenticated
    with check (
        public.is_admin()
        or (
            public.is_author_of(article_id)
            and exists (
                select 1
                from public.articles a
                where a.id = article_id
                  and a.status = 'draft'
            )
        )
    );

create policy "article_translations_update_author" on public.article_translations
    for update
    to authenticated
    using (
        public.is_author_of(article_id)
        and exists (
            select 1
            from public.articles a
            where a.id = article_id
              and a.status = 'draft'
        )
    )
    with check (
        public.is_author_of(article_id)
        and exists (
            select 1
            from public.articles a
            where a.id = article_id
              and a.status = 'draft'
        )
    );

create policy "article_translations_delete_author" on public.article_translations
    for delete
    to authenticated
    using (
        public.is_author_of(article_id)
        and exists (
            select 1
            from public.articles a
            where a.id = article_id
              and a.status = 'draft'
        )
    );

-- Admin full control.
create policy "article_translations_select_admin" on public.article_translations
    for select
    to authenticated
    using (public.is_admin());

create policy "article_translations_insert_admin" on public.article_translations
    for insert
    to authenticated
    with check (public.is_admin());

create policy "article_translations_update_admin" on public.article_translations
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "article_translations_delete_admin" on public.article_translations
    for delete
    to authenticated
    using (public.is_admin());
