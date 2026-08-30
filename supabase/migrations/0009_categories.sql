-- ============================================================================
-- 0009_categories.sql
--
-- Categories are a language-independent hierarchy (core row) with a
-- per-language translation table. parent_id supports nested navigation.
-- category.slug is a nullable canonical/machine slug; the public-facing,
-- language-scoped unique slug lives in category_translations (so Arabic and
-- Latin slugs coexist without collision).
-- ============================================================================

create table if not exists public.categories (
    id         uuid primary key default gen_random_uuid(),
    slug       text,
    parent_id  uuid references public.categories (id) on delete set null,
    sort_order integer not null default 0,
    is_active  boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists categories_parent_id_idx on public.categories (parent_id);

create trigger trg_categories_updated_at
    before update on public.categories
    for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

-- Public: active categories.
create policy "categories_select_public" on public.categories
    for select
    to anon, authenticated
    using (is_active = true);

-- Admin full CRUD.
create policy "categories_insert_admin" on public.categories
    for insert
    to authenticated
    with check (public.is_admin());

create policy "categories_update_admin" on public.categories
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "categories_delete_admin" on public.categories
    for delete
    to authenticated
    using (public.is_admin());

-- ============================================================================
-- category_translations
-- ============================================================================
create table if not exists public.category_translations (
    category_id      uuid not null references public.categories (id) on delete cascade,
    language_code    text not null references public.languages (code) on delete cascade,
    name             text not null,
    slug             text not null,
    description      text,
    seo_title        text,
    meta_description text,
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now(),

    primary key (category_id, language_code),

    -- Public URL slug is unique within each language.
    constraint category_translations_language_slug_unique unique (language_code, slug)
);

create trigger trg_category_translations_updated_at
    before update on public.category_translations
    for each row execute function public.set_updated_at();

alter table public.category_translations enable row level security;

-- Public: translations of active categories.
create policy "category_translations_select_public" on public.category_translations
    for select
    to anon, authenticated
    using (
        exists (
            select 1
            from public.categories c
            where c.id = category_id
              and c.is_active = true
        )
    );

-- Admin writes.
create policy "category_translations_insert_admin" on public.category_translations
    for insert
    to authenticated
    with check (public.is_admin());

create policy "category_translations_update_admin" on public.category_translations
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "category_translations_delete_admin" on public.category_translations
    for delete
    to authenticated
    using (public.is_admin());
