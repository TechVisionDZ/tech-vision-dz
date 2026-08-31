-- ============================================================================
-- 0032_category_tag_select_admin.sql
--
-- Root cause: categories, category_translations, tags and tag_translations
-- only have a SELECT policy for the public (`*_select_public`, 0009/0010) which
-- exposes rows/translations of ACTIVE entities only. There are no admin SELECT
-- policies. As a result, once an admin DEACTIVATES a category or tag, it (and
-- its translations) is filtered out entirely by RLS and disappears from the
-- admin list — the admin can no longer see, edit, or re-activate it. This is
-- the same class of bug fixed for author_translations in 0030 and matches the
-- `*_select_admin` policies present on every other content table
-- (articles/article_translations 0011, comments 0014, media 0013,
-- site_settings/social_links 0026, authors 0008).
--
-- Fix: add admin-only SELECT policies so admins can read inactive parent rows
-- and their translations (needed to inspect/edit/re-activate pre- or
-- de-activated content and to satisfy the ar-translation admin pre-check).
-- Nothing is broadened: anonymous users and non-admin authenticated users are
-- still limited to active entities and their translations by the existing
-- public policies, and all WRITE paths remain gated by the existing admin-only
-- insert/update/delete policies.
-- ============================================================================

-- categories (parent row): admins may see inactive rows too.
create policy "categories_select_admin" on public.categories
    for select
    to authenticated
    using (public.is_admin());

create policy "category_translations_select_admin" on public.category_translations
    for select
    to authenticated
    using (public.is_admin());

-- tags (parent row): admins may see inactive rows too.
create policy "tags_select_admin" on public.tags
    for select
    to authenticated
    using (public.is_admin());

create policy "tag_translations_select_admin" on public.tag_translations
    for select
    to authenticated
    using (public.is_admin());
