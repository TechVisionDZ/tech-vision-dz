-- ============================================================================
-- 0007_admin_policies_core.sql
--
-- Admin-oriented RLS policies for the early foundational tables
-- (languages, roles, user_roles, profiles). These are separated from their
-- table migrations only because they depend on public.is_admin(), which is
-- defined in 0006 after the dependency tables exist.
--
-- Every policy here grants a capability ONLY when public.is_admin() is true.
-- Anon and non-admin authenticated users are unaffected.
-- ============================================================================

-- ---- languages (admin full CRUD) ------------------------------------------
create policy "languages_select_admin" on public.languages
    for select
    to authenticated
    using (public.is_admin());

create policy "languages_insert_admin" on public.languages
    for insert
    to authenticated
    with check (public.is_admin());

create policy "languages_update_admin" on public.languages
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "languages_delete_admin" on public.languages
    for delete
    to authenticated
    using (public.is_admin());

-- ---- roles (admin can read/write all) -------------------------------------
create policy "roles_insert_admin" on public.roles
    for insert
    to authenticated
    with check (public.is_admin());

create policy "roles_update_admin" on public.roles
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "roles_delete_admin" on public.roles
    for delete
    to authenticated
    using (public.is_admin());

-- ---- user_roles (admin can select all, assign, revoke) ---------------------
create policy "user_roles_select_admin" on public.user_roles
    for select
    to authenticated
    using (public.is_admin());

create policy "user_roles_insert_admin" on public.user_roles
    for insert
    to authenticated
    with check (public.is_admin());

create policy "user_roles_delete_admin" on public.user_roles
    for delete
    to authenticated
    using (public.is_admin());

-- ---- profiles (admin can read all profiles) --------------------------------
create policy "profiles_select_admin" on public.profiles
    for select
    to authenticated
    using (public.is_admin());
