-- ============================================================================
-- 0038_cleanup_duplicate_languages_policy.sql
--
-- The languages registry ended up with two functionally identical public-read
-- policies:
--   * languages_select_public         (created in 0002_languages.sql)
--   * languages_select_public_active  (created in 0017_public_languages_read.sql)
--
-- Both allow anon/authenticated SELECT on is_active = true rows. RLS policies
-- OR together, so this is redundant (not a security hole) but confusing and
-- drift-prone. Drop the older duplicate; keep languages_select_public_active.
--
-- The corresponding GRANT (0018) is intentionally kept — with RLS enabled the
-- policy only takes effect when the role also holds table-level SELECT.
-- ============================================================================

drop policy if exists "languages_select_public" on public.languages;