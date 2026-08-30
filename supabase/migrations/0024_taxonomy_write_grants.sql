-- 0024_taxonomy_write_grants.sql
--
-- Minimal additive grants so admins can manage the taxonomy — authors,
-- categories, tags — and their translations. The existing *_insert_admin /
-- *_update_admin / *_delete_admin RLS policies (0008-0012) already gate every
-- write to authenticated admins; these grants simply make those policies
-- reachable, mirroring the SELECT grants (0019-0023). Nothing is broadened:
-- anon/authenticated non-admins are still blocked by RLS.

grant insert, update, delete on public.authors to authenticated;
grant insert, update, delete on public.author_translations to authenticated;
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.category_translations to authenticated;
grant insert, update, delete on public.tags to authenticated;
grant insert, update, delete on public.tag_translations to authenticated;