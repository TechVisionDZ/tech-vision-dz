-- ============================================================================
-- 0015_admin_audit_log.sql
--
-- Append-only audit trail for important admin/author actions.
--
-- IMMUTABILITY (defense in depth):
--   * RLS exposes no UPDATE or DELETE policy, so client-side roles (anon /
--     authenticated) cannot modify existing rows.
--   * service_role bypasses RLS, so an extra BEFORE UPDATE/DELETE trigger
--     raises an exception and hard-blocks any modification by any role.
--     The only way to alter the log is to drop the trigger (superuser).
-- ============================================================================

create table if not exists public.admin_audit_log (
    id         uuid primary key default gen_random_uuid(),
    actor_id   uuid references public.profiles (id) on delete set null,
    action     text not null,
    table_name text not null,
    row_id     uuid,
    old_value  jsonb,
    new_value  jsonb,
    created_at timestamptz not null default now()
);

create index if not exists admin_audit_log_actor_id_idx  on public.admin_audit_log (actor_id);
create index if not exists admin_audit_log_table_row_idx on public.admin_audit_log (table_name, row_id);

-- Hard immutability trigger (guards against service_role and any direct SQL).
create or replace function public.audit_log_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    raise exception 'admin_audit_log is append-only and cannot be modified or deleted.';
end;
$$;

create trigger trg_admin_audit_log_immutable
    before update or delete on public.admin_audit_log
    for each row execute function public.audit_log_immutable();

alter table public.admin_audit_log enable row level security;

-- Admins may append log entries.
create policy "admin_audit_log_insert_admin" on public.admin_audit_log
    for insert
    to authenticated
    with check (public.is_admin());

-- Admins may read the audit trail.
create policy "admin_audit_log_select_admin" on public.admin_audit_log
    for select
    to authenticated
    using (public.is_admin());

-- NOTE: There is deliberately NO update or delete policy here — the log is
-- immutable. The BEFORE UPDATE/DELETE trigger above enforces this at the
-- database level even for roles that bypass RLS.
