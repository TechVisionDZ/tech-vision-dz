-- ============================================================================
-- 0003_roles.sql
--
-- Static role catalog: 'admin', 'author', 'reader'. Assignment to users
-- happens via user_roles (0005).
--
-- Roles are readable by any authenticated user (needed to display role
-- names). Role management (insert/update/delete) is admin-only and is added
-- in 0007_admin_policies_core.sql once public.is_admin() exists.
-- ============================================================================

create table if not exists public.roles (
    id          uuid primary key default gen_random_uuid(),
    name        text not null unique,
    description text,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),

    constraint roles_name_lowercase check (name = lower(name))
);

create trigger trg_roles_updated_at
    before update on public.roles
    for each row execute function public.set_updated_at();

insert into public.roles (name, description)
values
    ('admin',  'Full management of content, users, roles and site data'),
    ('author', 'Create and manage their own articles while drafts'),
    ('reader', 'Authenticated reader account (future)')
on conflict (name) do nothing;

alter table public.roles enable row level security;

create policy "roles_select_authenticated" on public.roles
    for select
    to authenticated
    using (true);
