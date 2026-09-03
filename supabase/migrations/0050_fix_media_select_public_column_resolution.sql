-- ============================================================================
-- 0050_fix_media_select_public_column_resolution.sql
--
-- The "media_select_public" RLS policy on public.media has a latent bug
-- dating back to migration 0013: inside the correlated subquery that JOINs
-- article_media and articles, the bare column reference `id` is resolved by
-- PostgreSQL to `articles.id` (a.id) rather than the intended `media.id`,
-- because PostgreSQL's name resolution prefers the innermost scope that has
-- a matching column name.
--
-- As a result, the WHERE clause `am.media_id = id` compiles to
-- `am.media_id = a.id`, which compares a media UUID to an article UUID and
-- never matches.  The anon role therefore cannot read ANY rows from
-- public.media, causing all article cover images to fall back to the local
-- SVG placeholder.
--
-- Previous attempt 0048/0049 used the same `am.media_id = id` form and was
-- silently re-bugged by the same resolution rule.
--
-- Fix: restructure the subquery so articles a is in a nested IN (...) clause,
-- keeping it out of the outer subquery's FROM scope.  This prevents the name
-- collision: bare `id` now unambiguously refers to the outer media.id.
--
-- ADDITIVE + NON-DESTRUCTIVE + IDEMPOTENT.
-- ============================================================================

-- 1. Ensure the table-level privilege is in place (idempotent).
grant select on public.media to anon, authenticated;

-- 2. Drop all previous versions of the broken policy.
drop policy if exists "media_select_public" on public.media;

-- 3. Recreate with a restructured subquery that avoids the column-name
--    collision.  The article-status check is in a nested IN (...) subquery,
--    keeping articles a out of the outer subquery's FROM scope so that the
--    bare `id` correctly resolves to the outer media.id.
create policy "media_select_public"
on public.media
for select
to anon, authenticated
using (
    exists (
        select 1
        from public.article_media am
        where am.media_id = id
          and am.article_id in (
              select a.id
              from public.articles a
              where a.status = 'published'
          )
    )
);
