-- 0028_articles_write_grants.sql
--
-- Minimal additive grants so admins can manage articles and their cascade
-- children. The existing *_insert_admin / *_update_admin / *_delete_admin RLS
-- policies (0011-0013) already gate every write to authenticated admins; these
-- grants simply make those policies reachable, mirroring the SELECT grants
-- (0019-0020) and the write grants already added for media (0022) and the
-- taxonomy (0024). Nothing is broadened: anon/authenticated non-admins are
-- still blocked by RLS.
--
-- All three tables must be granted together because deleting an article
-- cascades into article_translations and article_tags (both `on delete
-- cascade`), and each cascade step is subject to its own table privilege
-- check plus RLS.

grant insert, update, delete on public.articles to authenticated;
grant insert, update, delete on public.article_translations to authenticated;
grant insert, update, delete on public.article_tags to authenticated;
