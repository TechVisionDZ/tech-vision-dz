-- ============================================================================
-- 0005_user_roles.sql
--
-- Many-to-many assignment of roles to profiles. Supports one or more roles
-- per user and future fine-grained permissions.
--
-- A user can SELECT their own roles. Assignment/revocation is admin-only
-- (insert/delete) and is added in 0007_admin_policies_core.sql once
-- public.is_admin() exists. There is intentionally no UPDATE path: roles are
-- granted and revoked by inserting/deleting rows.
-- ============================================================================

create table if not exists public.user_roles (
    user_id    uuid not null references public.profiles (id) on delete cascade,
    role_id    uuid not null references public.roles (id) on delete cascade,
    granted_at timestamptz not null default now(),
    granted_by uuid references public.profiles (id) on delete set null,

    primary key (user_id, role_id)
);

create index if not exists user_roles_user_id_idx on public.user_roles (user_id);
create index if not exists user_roles_role_id_idx on public.user_roles (role_id);

alter table public.user_roles enable row level security;

-- A user may read their own role assignments.
create policy "user_roles_select_own" on public.user_roles
    for select
    to authenticated
    using (user_id = auth.uid());

-- An admin may read all role assignments (defined in 0007 as well once the
-- helper exists; see note).
