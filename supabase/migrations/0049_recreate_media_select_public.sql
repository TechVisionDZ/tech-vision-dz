-- ============================================================================
-- 0049_recreate_media_select_public.sql
--
-- The "media_select_public" RLS policy on public.media has a bug: its
-- correlated subquery compares `am.media_id = a.id` instead of
-- `am.media_id = id` (where bare `id` resolves to media.id).  This means
-- the EXISTS subquery never matches, so the anon role cannot read ANY rows
-- from public.media.  Cover images and all other media metadata are
-- invisible to the public site.
--
-- Fix: drop the broken policy and recreate it with the correct condition.
--
-- ADDITIVE + NON-DESTRUCTIVE + IDEMPOTENT.
-- ============================================================================

-- 1. Ensure the table-level privilege is in place (idempotent).
grant select on public.media to anon, authenticated;

-- 2. Drop the broken policy (regardless of its current condition).
drop policy if exists "media_select_public" on public.media;

-- 3. Recreate with the correct condition: am.media_id = id (media.id).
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
