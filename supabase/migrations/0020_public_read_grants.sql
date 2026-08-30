-- ============================================================================
-- 0020_public_read_grants.sql
--
-- Grant minimum read (SELECT) privileges to the public roles (anon/
-- authenticated) on every table the public website reads.
--
-- RLS already governs WHAT each role may see (e.g. only published articles
-- and their translations, only active categories/authors/tags, only media of
-- published articles). This migration only supplies the missing PostgreSQL
-- table privileges that the existing RLS policies require — RLS alone cannot
-- allow a row through if the role has no SELECT on the table.
--
-- Pattern matches 0018 (languages) and 0019 (articles). Only SELECT is
-- granted; no INSERT/UPDATE/DELETE, so public roles can never modify data.
-- ============================================================================

-- Article content + per-locale SEO.
grant select on public.article_translations to anon, authenticated;

-- Categories and their translations.
grant select on public.categories            to anon, authenticated;
grant select on public.category_translations to anon, authenticated;

-- Authors and their translations.
grant select on public.authors            to anon, authenticated;
grant select on public.author_translations to anon, authenticated;

-- Tags and their translations.
grant select on public.tags            to anon, authenticated;
grant select on public.tag_translations to anon, authenticated;

-- Media registry and the article attachment junctions (cover/inline/gallery).
grant select on public.media         to anon, authenticated;
grant select on public.article_media to anon, authenticated;
grant select on public.article_tags  to anon, authenticated;
