-- ============================================================================
-- 0034_site_settings_about_contact.sql
--
-- Root cause: the site_settings table (0026) only stores the site identity
-- fields (site_name, tagline, description, ...). The public About and Contact
-- pages were therefore hardcoded static content with no database storage, and
-- the Admin Settings UI had no way to edit them. To make About/Contact content
-- editor-controlled (Supabase as the source of truth) we add two plain-text
-- content columns to the existing singleton row.
--
-- Pure additive, security-preserving:
--   * The single `site_settings_enable`+addition is a column add only.
--   * The new columns are readable by the SAME public roles that may already
--     read the other public settings columns (anon/authenticated), and writable
--     by the SAME authenticated-admins-only UPDATE/INSERT grants. Nothing is
--     broadened: RLS policies (site_settings_select_public/update_admin) are
--     unchanged.
--   * Existing values are untouched; empty columns fall back to the page
--     defaults in the frontend.
-- ============================================================================

alter table public.site_settings
    add column if not exists about_content   text,
    add column if not exists contact_content text;

-- Extend the public SELECT grant to the new content columns (same roles).
grant select (id, site_name, tagline, description, default_language, logo_path, logo_dark_path, about_content, contact_content)
    on public.site_settings to anon, authenticated;

-- Extend the admin UPDATE and INSERT grants to the new columns.
grant update (site_name, tagline, description, default_language, about_content, contact_content)
    on public.site_settings to authenticated;

grant insert (site_name, tagline, description, default_language, logo_path, logo_dark_path, about_content, contact_content)
    on public.site_settings to authenticated;
