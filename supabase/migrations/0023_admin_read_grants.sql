-- 0023_admin_read_grants.sql
--
-- Minimal additive grants so admins (via the existing *_select_admin RLS
-- policies) can read profiles, comments, and the audit log. Public/non-admin
-- rows stay filtered by RLS; no new policies and nothing is broadened.

grant select on public.profiles to authenticated;
grant select on public.comments to authenticated;
grant select on public.admin_audit_log to authenticated;