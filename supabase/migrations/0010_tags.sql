-- ============================================================================
-- 0010_tags.sql
--
-- Tags are a language-independent core entity (tags) with localized labels
-- and slugs (tag_translations). tag.slug is a canonical/machine slug; the
-- public-facing language-scoped slug lives in tag_translations.
--
-- Becoming multilingual from V1 means Arabic, French and English labels and
-- slugs are available immediately, and more languages can be added without
-- touching the tags table.
-- ============================================================================

create table if not exists public.tags (
    id        uuid primary key default gen_random_uuid(),
    slug      text not null unique,
    sort_order integer not null default 0,
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create trigger trg_tags_updated_at
    before update on public.tags
    for each row execute function public.set_updated_at();

alter table public.tags enable row level security;

-- Public: active tags.
create policy "tags_select_public" on public.tags
    for select
    to anon, authenticated
    using (is_active = true);

-- Admin full CRUD.
create policy "tags_insert_admin" on public.tags
    for insert
    to authenticated
    with check (public.is_admin());

create policy "tags_update_admin" on public.tags
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "tags_delete_admin" on public.tags
    for delete
    to authenticated
    using (public.is_admin());

-- ============================================================================
-- tag_translations
-- ============================================================================
create table if not exists public.tag_translations (
    tag_id       uuid not null references public.tags (id) on delete cascade,
    language_code text not null references public.languages (code) on delete cascade,
    label        text not null,
    slug         text not null,
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now(),

    primary key (tag_id, language_code),

    -- Public URL slug unique within each language.
    constraint tag_translations_language_slug_unique unique (language_code, slug)
);

create trigger trg_tag_translations_updated_at
    before update on public.tag_translations
    for each row execute function public.set_updated_at();

alter table public.tag_translations enable row level security;

-- Public: translations of active tags.
create policy "tag_translations_select_public" on public.tag_translations
    for select
    to anon, authenticated
    using (
        exists (
            select 1
            from public.tags t
            where t.id = tag_id
              and t.is_active = true
        )
    );

-- Admin writes.
create policy "tag_translations_insert_admin" on public.tag_translations
    for insert
    to authenticated
    with check (public.is_admin());

create policy "tag_translations_update_admin" on public.tag_translations
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "tag_translations_delete_admin" on public.tag_translations
    for delete
    to authenticated
    using (public.is_admin());
