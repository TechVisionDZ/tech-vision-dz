-- ============================================================================
-- 0048_fix_media_public_read.sql
--
-- PROBLEM
--   The anon role (used by the public site's Supabase client) cannot read any
--   rows from public.media, even though:
--     * migration 0013 created a "media_select_public" policy allowing
--       anon/authenticated to SELECT media linked to published articles;
--     * migration 0020 granted SELECT on public.media to anon, authenticated.
--
--   As a result, every PostgREST embedded join from article_media → media
--   returns null, so article cover images fall back to the local SVG
--   placeholder on the homepage.
--
-- FIX
--   Drop and recreate the "media_select_public" policy to guarantee it is in
--   a known-good state. Re-state the SELECT grant (idempotent) to ensure the
--   table-level privilege is present. Both statements are safe to re-apply on
--   an already-correct database.
--
-- ADDITIVE + NON-DESTRUCTIVE.
-- ============================================================================

-- 1. Ensure anon and authenticated can SELECT from public.media.
--    This is idempotent: re-granting an existing privilege is a no-op.
grant select on public.media to anon, authenticated;

-- 2. Recreate the public-read policy for media linked to published articles.
--    Drop first to avoid duplicate-policy errors if the old policy somehow
--    still exists in a broken state.
drop policy if exists "media_select_public" on public.media;

create policy "media_select_public"
on public.media
for select
to anon, authenticated
using (
    exists (
        select 1
        from public.article_media am
        join public.articles a on a.id = am.article_id
        where am.media_id = id
          and a.status = 'published'
    )
);
