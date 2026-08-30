-- ============================================================================
-- 0004_profiles.sql
--
-- 1:1 application-facing profile for each Supabase Auth user.
--   id = auth.users.id (no generated id)
--
-- Decoupling auth from content ownership: profiles are the account layer;
-- authors (0008) are the content-ownership layer. A profile may have zero or
-- one author record, and an author may outlive account changes.
--
-- Self-service policies (read/update own row) are defined here. Admin
-- SELECT of all profiles is added in 0007_admin_policies_core.sql (it needs
-- public.is_admin()).
-- ============================================================================

create table if not exists public.profiles (
    id                 uuid primary key references auth.users (id) on delete cascade,
    display_name       text,
    email              text,
    avatar_url         text,
    preferred_language text references public.languages (code),
    created_at         timestamptz not null default now(),
    updated_at         timestamptz not null default now()
);

create trigger trg_profiles_updated_at
    before update on public.profiles
    for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

-- A user may read their own profile.
create policy "profiles_select_own" on public.profiles
    for select
    to authenticated
    using (auth.uid() = id);

-- A user may update their own profile.
create policy "profiles_update_own" on public.profiles
    for update
    to authenticated
    using (auth.uid() = id)
    with check (auth.uid() = id);

-- A user may insert their own profile row if it does not already exist.
create policy "profiles_insert_own" on public.profiles
    for insert
    to authenticated
    with check (auth.uid() = id);
