-- ============================================================================
-- 0008_authors.sql
--
-- Authors are a language-independent identity (content ownership layer),
-- distinct from profiles (auth account layer). A profile may link to at most
-- one author record; an author may outlive account/display changes.
--
-- Multilingual identity lives in author_translations (display_name, bio,
-- localized SEO). author.slug is a canonical machine slug; the localized
-- unique slug lives in author_translations so Arabic-script and Latin-script
-- slugs can coexist.
--
-- This migration also defines is_author() and current_author_id() security
-- helpers, which depend on the authors table (created below, before them).
-- ============================================================================

-- ============================================================================
-- authors
-- ============================================================================
create table if not exists public.authors (
    id         uuid primary key default gen_random_uuid(),
    profile_id uuid references public.profiles (id) on delete set null,
    slug       text not null unique,
    avatar_url text,
    is_active  boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create trigger trg_authors_updated_at
    before update on public.authors
    for each row execute function public.set_updated_at();

comment on column public.authors.profile_id is
    'Nullable link to the auth profile. Content ownership is decoupled from '
    'the account so an author record can persist independently of the account.';

-- ---- helper functions (see 0006 for security-definer notes) -----------------
create or replace function public.is_author()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.authors a
        where a.profile_id = auth.uid()
          and a.is_active = true
    );
$$;

revoke all on function public.is_author() from public;
grant execute on function public.is_author() to authenticated;

create or replace function public.current_author_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
    select a.id
    from public.authors a
    where a.profile_id = auth.uid()
      and a.is_active = true
    limit 1;
$$;

revoke all on function public.current_author_id() from public;
grant execute on function public.current_author_id() to authenticated;

-- ============================================================================
-- author_translations
-- ============================================================================
create table if not exists public.author_translations (
    author_id        uuid not null references public.authors (id) on delete cascade,
    language_code    text not null references public.languages (code) on delete cascade,
    display_name     text not null,
    bio              text,
    seo_title        text,
    meta_description text,
    slug             text not null,
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now(),

    primary key (author_id, language_code),

    -- A displayed slug must be unique within a language.
    constraint author_translations_language_slug_unique unique (language_code, slug)
);

create trigger trg_author_translations_updated_at
    before update on public.author_translations
    for each row execute function public.set_updated_at();

-- Author primary-language (ar) requirement: an active author must expose an
-- Arabic translation. Because author_translations reference the author row
-- (FK), an author can never be INSERTED directly as active — the Arabic
-- translation only becomes attachable after the author row exists. So this
-- trigger enforces "activate (is_active = true) only once an ar translation
-- exists", consistent with the articles pattern of not inserting a row into
-- its live state.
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
             and t.language_code = 'ar'
       ) then
        raise exception 'An active author must have an Arabic (ar) translation in author_translations.';
    end if;
    return new;
end;
$$;

create trigger trg_authors_ar_translation
    before insert or update on public.authors
    for each row execute function public.enforce_author_ar_translation();

-- Protect the Arabic translation: block deleting it for an active author.
create or replace function public.protect_author_ar_translation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.language_code = 'ar'
       and exists (
           select 1
           from public.authors a
           where a.id = old.author_id
             and a.is_active = true
       ) then
        raise exception 'Cannot delete the Arabic translation of an active author.';
    end if;
    return old;
end;
$$;

create trigger trg_author_translations_protect_ar
    before delete on public.author_translations
    for each row execute function public.protect_author_ar_translation();

-- ============================================================================
-- RLS: authors
-- ============================================================================
alter table public.authors enable row level security;

-- Public: everyone can read active authors (author profiles shown to readers).
create policy "authors_select_public" on public.authors
    for select
    to anon, authenticated
    using (is_active = true);

-- Admin: full lifecycle of author identity records.
create policy "authors_select_admin" on public.authors
    for select
    to authenticated
    using (public.is_admin());

create policy "authors_insert_admin" on public.authors
    for insert
    to authenticated
    with check (public.is_admin());

create policy "authors_update_admin" on public.authors
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "authors_delete_admin" on public.authors
    for delete
    to authenticated
    using (public.is_admin());

-- ============================================================================
-- RLS: author_translations
-- ============================================================================
alter table public.author_translations enable row level security;

-- Public: readable alongside public author rows.
create policy "author_translations_select_public" on public.author_translations
    for select
    to anon, authenticated
    using (
        exists (
            select 1
            from public.authors a
            where a.id = author_id
              and a.is_active = true
        )
    );

-- Admin only for writes.
create policy "author_translations_insert_admin" on public.author_translations
    for insert
    to authenticated
    with check (public.is_admin());

create policy "author_translations_update_admin" on public.author_translations
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "author_translations_delete_admin" on public.author_translations
    for delete
    to authenticated
    using (public.is_admin());
