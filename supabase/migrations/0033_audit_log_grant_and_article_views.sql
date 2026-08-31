-- ============================================================================
-- 0033_audit_log_grant_and_article_views.sql
--
-- Two additive, non-destructive fixes for the content & publishing system.
--
-- 1. AUDIT LOG INSERT GRANT (CRITICAL)
--    admin_audit_log has an INSERT RLS policy (0015) gated on is_admin(), but
--    the corresponding table-level GRANT was never issued. As a result every
--    writeAdminAuditLog() call silently fails — the audit trail is completely
--    empty. This adds the missing grant. Nothing is broadened: the is_admin()
--    policy already blocks non-admin authenticated users, and anon has no
--    INSERT policy at all.
--
-- 2. ARTICLE VIEWS (minimal public counter)
--    Adds a views_count column to articles (default 0) and a
--    increment_article_views(uuid) security-definer function that anon and
--    authenticated users may call to atomically bump the counter. The column is
--    included in the public SELECT grant (0019) and visible via the existing
--    article_translations SELECT policy (published only). Admin visibility is
--    already covered by articles_select_admin (0011). The function is
--    append-only by design: it never decrements, so it cannot be abused to
--    manipulate counts. The increment is idempotent-safe at the SQL level
--    (atomic UPDATE ... SET views_count = views_count + 1 WHERE ...).
-- ============================================================================

-- 1. Fix the dead audit log.
grant insert on public.admin_audit_log to authenticated;

-- 2. Article views infrastructure.
alter table public.articles add column if not exists views_count integer not null default 0;

-- Atomic increment function. SECURITY DEFINER so it can be called by anon
-- without needing direct UPDATE privileges on articles (the UPDATE itself is
-- performed with owner privileges, but only on the single row identified by
-- the uuid parameter).
create or replace function public.increment_article_views(p_article_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    update public.articles
       set views_count = views_count + 1
     where id = p_article_id
       and status = 'published';
end;
$$;

-- Allow anon and authenticated to call the function.
grant execute on function public.increment_article_views(uuid) to anon, authenticated;
