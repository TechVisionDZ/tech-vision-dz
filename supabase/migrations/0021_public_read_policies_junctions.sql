-- ============================================================================
-- 0021_public_read_policies_junctions.sql
--
-- Add PUBLIC read (SELECT) policies for the two article junction tables that
-- previously had no public read path:
--
--   article_media  — which media are attached to an article (cover, inline…)
--   article_tags   — which tags an article carries
--
-- The public site renders an article's cover image and tag list, so these
-- joins must be readable by anon/authenticated. Consistent with the existing
-- `media_select_public` / `article_translations_select_public` policies, both
-- are restricted to rows whose parent article is PUBLISHED, so nothing about
-- drafts is exposed.
--
-- See also 0020, which grants the underlying SELECT table privilege.
-- ============================================================================

-- Public: media attachments of a published article.
create policy "article_media_select_public"
on public.article_media
for select
to anon, authenticated
using (
    exists (
        select 1
        from public.articles a
        where a.id = article_id
          and a.status = 'published'
    )
);

-- Public: tags of a published article.
create policy "article_tags_select_public"
on public.article_tags
for select
to anon, authenticated
using (
    exists (
        select 1
        from public.articles a
        where a.id = article_id
          and a.status = 'published'
    )
);
