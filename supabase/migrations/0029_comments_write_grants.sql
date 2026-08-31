-- 0029_comments_write_grants.sql
--
-- Minimal additive grants so admins can moderate comments. The existing RLS
-- policies (0014) already gate every moderation write to authenticated admins:
--   * comments_update_admin (is_admin()) allows status changes
--     (approve / reject / soft-delete to 'deleted') plus moderated_by/moderated_at.
--   * comments_delete_admin (is_admin()) allows hard deletion.
-- These grants merely make those policies reachable from the public API,
-- mirroring the SELECT grant added in 0023 and the write grants for media
-- (0022), taxonomy (0024), and articles (0028). Nothing is broadened: comment
-- INSERT remains author-scoped and always forced to 'pending'
-- (comments_insert_user, 0014), and anon / authenticated non-admins still
-- cannot UPDATE or DELETE via RLS.

grant update, delete on public.comments to authenticated;
