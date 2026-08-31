-- 0030_author_translations_select_admin.sql
--
-- Root cause: author_translations only has a SELECT policy for the public
-- (`author_translations_select_public`, 0008) which exposes translations of
-- ACTIVE authors only. There is no admin SELECT policy, and the table-level
-- SELECT grant (0020) is policy-filtered. As a result, when an admin lists a
-- NEWLY CREATED (inactive) author, its Arabic translation is filtered out by
-- RLS, so the admin UI's activation pre-check (which requires a complete
-- Arabic translation) cannot see it and blocks activation — even though the
-- Arabic translation row exists in the database.
--
-- This mirrors the `*_select_admin` policies already present for every other
-- content table (articles/article_translations 0011, comments 0014, media 0013,
-- site_settings/social_links 0026). It lets admins read translations of
-- inactive authors (needed to inspect/edit pre-activation content and to
-- satisfy the ar-translation activation pre-check). Nothing is broadened:
-- anonymous users and non-admin authenticated users are still limited to
-- translations of active authors by the existing public policy, and all
-- WRITE paths remain gated by the existing admin-only insert/update/delete
-- policies.

create policy "author_translations_select_admin" on public.author_translations
    for select
    to authenticated
    using (public.is_admin());
