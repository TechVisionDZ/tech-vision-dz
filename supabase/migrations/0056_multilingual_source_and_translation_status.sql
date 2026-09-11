-- ============================================================================
-- 0056_multilingual_source_and_translation_status.sql
--
-- Phase 2 (approved D1/D2/D3): make Algerian Darija the single source-of-truth
-- language and prepare article_translations for AI translation.
--
-- WHAT THIS DOES
--   1. Registers 'arq' (Algerian Arabic / الـدارجة) as the primary language.
--      'ar' STOPS being the primary/source: it becomes a TARGET translation
--      (Modern Standard Arabic, produced by the AI pipeline).
--   2. Re-badges every existing 'ar' translation row to 'arq' in the four
--      content/taxonomy translation tables. Content, slugs, timestamps, keys
--      and relationships are unchanged: only the language_code attribute moves.
--      Because no 'arq' rows exist anywhere (verified against production with
--      read-only queries), the re-badge is collision-free by construction.
--   3. Adds translation status/metadata columns to article_translations so
--      machine translations can be tracked (pending/translating/completed/
--      failed/outdated + provider/model/hash/machine flag/attempts).
--      Existing rows default to status='completed' because they are the
--      original source content.
--   4. Makes every publish/protection trigger PRIMARY-LANGUAGE aware instead of
--      hard-coding 'ar'. The primary language is looked up from the languages
--      registry, so "source" == "is_primary" everywhere.
--   5. Filters the public single-article RPC to completed translations.
--
-- REVERSIBILITY
--   A mirror rollback script lives in supabase/rollback/0056...sql (restores
--   'ar', the old triggers and drops the new columns). NOT applied to any
--   database by this task.
--
-- ORDER OF STATEMENTS MATTERS (FK + partial unique index):
--   a) unset 'ar' is_primary BEFORE inserting 'arq' with is_primary=true
--      (languages_single_primary_idx allows at most one primary);
--   b) insert 'arq' BEFORE the UPDATEs that reference it (FK to languages);
--   c) all statements are inside the single migration transaction.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Language registry: 'arq' becomes primary (source); 'ar' stays a target.
-- ----------------------------------------------------------------------------
update public.languages
   set is_primary = false
 where code = 'ar';

insert into public.languages (code, name, native_name, is_rtl, is_primary, sort_order)
values ('arq', 'Algerian Arabic', 'الدارجة', true, true, 5)
on conflict (code) do update
   set name = excluded.name,
       native_name = excluded.native_name,
       is_rtl = excluded.is_rtl,
       is_primary = excluded.is_primary,
       sort_order = excluded.sort_order;

-- ----------------------------------------------------------------------------
-- 2. Translation status + machine-translation metadata columns.
-- ----------------------------------------------------------------------------
alter table public.article_translations
    add column if not exists status text not null default 'completed',
    add column if not exists provider text,
    add column if not exists model text,
    add column if not exists source_content_hash text,
    add column if not exists is_machine_generated boolean not null default false,
    add column if not exists error_message text,
    add column if not exists translated_at timestamptz,
    add column if not exists last_attempt_at timestamptz,
    add column if not exists attempts_count integer not null default 0;

do $$
begin
    if not exists (
        select 1
        from pg_constraint
        where conname = 'article_translations_status_check'
    ) then
        alter table public.article_translations
            add constraint article_translations_status_check
            check (status in ('pending', 'translating', 'completed', 'failed', 'outdated'));
    end if;
end;
$$;

comment on column public.article_translations.status is
    'Translation lifecycle: pending/translating/completed/failed/outdated. '
    'Human-authored (source) rows are completed by default.';

create index if not exists article_translations_article_status_idx
    on public.article_translations (article_id, status);

-- Public translation rows: only *completed* translations of published articles
-- are exposed. pending/translating/failed/outdated rows stay internal, so
-- stale machine output is never readable through the public API.
drop policy if exists "article_translations_select_public" on public.article_translations;
create policy "article_translations_select_public" on public.article_translations
    for select
    to anon, authenticated
    using (
        status = 'completed'
        and exists (
            select 1
            from public.articles a
            where a.id = article_id
              and a.status = 'published'
        )
    );

-- ----------------------------------------------------------------------------
-- 3. Re-badge existing source rows: 'ar' -> 'arq' (article + taxonomy).
--    Content/slugs/timestamps untouched. No 'arq' rows exist, so no conflicts.
-- ----------------------------------------------------------------------------
update public.article_translations set language_code = 'arq' where language_code = 'ar';
update public.author_translations  set language_code = 'arq' where language_code = 'ar';
update public.category_translations set language_code = 'arq' where language_code = 'ar';
update public.tag_translations     set language_code = 'arq' where language_code = 'ar';

-- ----------------------------------------------------------------------------
-- 4. site_settings default tracks the source language.
-- ----------------------------------------------------------------------------
update public.site_settings
   set default_language = 'arq'
 where default_language = 'ar';

-- ----------------------------------------------------------------------------
-- 5. Publish / protection triggers become primary-language aware.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_article_publish_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    -- An article can never be inserted directly as published: on INSERT no
    -- translations exist yet, so the primary-language requirement could not
    -- be met.
    if tg_op = 'INSERT' and new.status = 'published' then
        raise exception 'An article cannot be created in the published state; publish it after adding translations.';
    end if;

    -- The primary (source) translation is required for publishing, enforced at
    -- DB level, not application logic alone. Other languages are never required.
    if new.status = 'published'
       and not exists (
           select 1
           from public.article_translations t
           where t.article_id = new.id
             and t.language_code = (select code from public.languages where is_primary)
       ) then
        raise exception 'Cannot publish an article without a primary-language (source) translation.';
    end if;

    -- Record the ACTUAL publication timestamp when the article goes live.
    if new.status = 'published' and new.published_at is null then
        new.published_at := now();
    end if;

    return new;
end;
$$;

-- Protect the primary (source) translation of a published article.
create or replace function public.protect_article_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.language_code = (select code from public.languages where is_primary)
       and exists (
           select 1
           from public.articles a
           where a.id = old.article_id
             and a.status = 'published'
       ) then
        raise exception 'Cannot delete the primary-language (source) translation of a published article.';
    end if;
    return old;
end;
$$;

-- Authors must expose a primary-language (source) translation before activation.
create or replace function public.enforce_author_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.is_active = true
       and not exists (
           select 1
           from public.author_translations t
           where t.author_id = new.id
             and t.language_code = (select code from public.languages where is_primary)
       ) then
        raise exception 'An active author must have a primary-language (source) translation in author_translations.';
    end if;
    return new;
end;
$$;

-- Protect the primary (source) translation of an active author.
create or replace function public.protect_author_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.language_code = (select code from public.languages where is_primary)
       and exists (
           select 1
           from public.authors a
           where a.id = old.author_id
             and a.is_active = true
       ) then
        raise exception 'Cannot delete the primary-language (source) translation of an active author.';
    end if;
    return old;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Public single-article lookup: only completed translations are served.
--    Recreates 0037 with a status filter and an 'arq' default (source).
-- ----------------------------------------------------------------------------
create or replace function public.get_published_article_by_slug(
    p_slug text,
    p_lang text default 'arq'
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select jsonb_build_object(
        'id', a.id,
        'status', a.status,
        'featured', a.featured,
        'published_at', a.published_at,
        'reading_time_minutes', a.reading_time_minutes,
        'views_count', a.views_count,
        'author_id', a.author_id,
        'category_id', a.category_id,
        'translation', jsonb_build_object(
            'language_code', at_.language_code,
            'title', at_.title,
            'slug', at_.slug,
            'excerpt', at_.excerpt,
            'body', at_.body,
            'seo_title', at_.seo_title,
            'meta_description', at_.meta_description,
            'keywords', at_.keywords
        ),
        'author', case when au.id is not null then jsonb_build_object(
            'id', au.id,
            'slug', au.slug,
            'avatar_url', au.avatar_url,
            'name', autr.display_name,
            'bio', autr.bio
        ) else null end,
        'category', case when ca.id is not null then jsonb_build_object(
            'id', ca.id,
            'slug', catr.slug,
            'name', catr.name,
            'description', catr.description
        ) else null end,
        'tags', coalesce((
            select jsonb_agg(jsonb_build_object(
                'id', t.id,
                'slug', ttr.slug,
                'label', ttr.label
            ) order by t.sort_order)
            from public.article_tags atg
            join public.tags t on t.id = atg.tag_id
            join public.tag_translations ttr
              on ttr.tag_id = t.id and ttr.language_code = p_lang
            where atg.article_id = a.id
        ), '[]'::jsonb),
        'cover', (
            select jsonb_build_object(
                'storage_path', m.storage_path,
                'bucket', m.bucket,
                'alt', m.alt_text
            )
            from public.article_media am
            join public.media m on m.id = am.media_id
            where am.article_id = a.id and am.role = 'cover'
            limit 1
        )
    )
    from public.articles a
    join public.article_translations at_
      on at_.article_id = a.id
     and at_.language_code = p_lang
     and at_.status = 'completed'
     and at_.slug = p_slug
    left join public.authors au on au.id = a.author_id
    left join public.author_translations autr
      on autr.author_id = au.id and autr.language_code = p_lang
    left join public.categories ca on ca.id = a.category_id
    left join public.category_translations catr
      on catr.category_id = ca.id and catr.language_code = p_lang
    where a.status = 'published'
    limit 1
$$;

-- Allow anonymous and authenticated callers to use it (unchanged grant).
grant execute on function public.get_published_article_by_slug(text, text) to anon, authenticated;