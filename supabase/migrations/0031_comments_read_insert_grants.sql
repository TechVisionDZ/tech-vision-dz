-- ============================================================================
-- 0031_comments_read_insert_grants.sql
--
-- Root cause: the comments RLS policies (0014) define a public read path
-- (`comments_select_public` — approved comments to anon/authenticated) and a
-- reader post path (`comments_insert_user` — authenticated user's own comments
-- forced to 'pending'), but the corresponding table GRANTs are missing, so the
-- policies are unreachable via the PostgREST public API:
--   * comment SELECT was granted only to `authenticated` (0023), not `anon`,
--     so logged-out readers cannot render approved comments;
--   * comment INSERT was never granted at all, so authenticated readers
--     cannot post comments even though the policy exists.
--
-- This mirrors how 0028/0029 added grants to make existing article/comment
-- policies reachable. Nothing is broadened: the anon SELECT grant is still
-- filtered by RLS to `status = 'approved'` only, and the authenticated INSERT
-- grant is still gated by RLS to the user's own pending comment
-- (`author_id = auth.uid() and status = 'pending'`). No moderation or delete
-- path is affected (moderation grants were added in 0029).
-- ============================================================================

grant select on public.comments to anon;

grant insert on public.comments to authenticated;
