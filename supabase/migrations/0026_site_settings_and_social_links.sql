-- ============================================================================
-- 0026_site_settings_and_social_links.sql
--
-- Settings & Social Management phase.
--
-- Strictly additive, per the approved plan:
--   * site_settings — a single-row table holding the site's public identity
--     and branding fields. Signed in by a boolean PK (single row) with the
--     current hardcoded values seeded from src/data/mock.ts.
--   * social_links — the CMS-managed set of external social links. Only
--     active links are exposed to public roles; admins hold full CRUD.
--   * RLS follows the established project pattern: public reads via
--     *_select_public policies (kept to the public columns for settings,
--     and to active rows for social links), plus admin FULL CRUD policies
--     gated on public.is_admin() (0006).
--   * Minimal additive grants mirroring 0020-0025: SELECT to anon/
--     authenticated for the public columns/rows, INSERT/UPDATE/DELETE to
--     authenticated for admins. Nothing is broadened.
--
-- Security notes:
--   * No grants or policies give anon or non-admin authenticated users any
--     write access.
--   * site_settings carries no secrets; only public branding fields.
--   * social_links restricts public reads to is_active = true rows.
--   * No service-role key involved — this is schema only.
--   * URL values are constrained to https:// so unsafe schemes (e.g.
--     javascript:) can never be stored at the database layer.
-- ============================================================================

-- ============================================================================
-- 1. site_settings (single-row site identity)
-- ============================================================================

create table if not exists public.site_settings (
    id               boolean primary key default true,
    site_name        text not null default 'TECH VISION DZ',
    tagline          text,
    description      text,
    default_language text not null default 'ar',
    logo_path        text not null default 'images/logo.png',
    logo_dark_path   text not null default 'images/logo-dark.png',
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now(),

    -- A boolean PK forces exactly one configuration row.
    constraint site_settings_single_row check (id)
);

comment on table public.site_settings is
    'Singleton site configuration. The boolean primary key allows at most one row.';

comment on column public.site_settings.id is
    'Constant boolean true acting as the fixed identity of the single settings row.';

-- Stamp updated_at on changes.
create trigger trg_site_settings_updated_at
    before update on public.site_settings
    for each row execute function public.set_updated_at();

-- Seed the singleton from the current hardcoded site identity (mock.ts).
insert into public.site_settings (
    id, site_name, tagline, description, default_language, logo_path, logo_dark_path
)
values (
    true,
    'TECH VISION DZ',
    'رؤية تقنية لمستقبل الجزائر',
    'منصة إخبارية تقنية جزائرية تغطي آخر أخبار التكنولوجيا والذكاء الاصطناعي والشركات الناشئة.',
    'ar',
    'images/logo.png',
    'images/logo-dark.png'
)
on conflict (id) do nothing;

alter table public.site_settings enable row level security;

-- Public roles may read only the fields the public site consumes.
create policy "site_settings_select_public" on public.site_settings
    for select
    to anon, authenticated
    using (true);

-- Admin-only full read + writes (gated on public.is_admin(), 0006).
create policy "site_settings_select_admin" on public.site_settings
    for select
    to authenticated
    using (public.is_admin());

create policy "site_settings_insert_admin" on public.site_settings
    for insert
    to authenticated
    with check (public.is_admin());

create policy "site_settings_update_admin" on public.site_settings
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

-- ============================================================================
-- 2. social_links (CMS-managed external social links)
-- ============================================================================

create table if not exists public.social_links (
    id         uuid primary key default gen_random_uuid(),
    platform   text not null,
    url        text not null,
    is_active  boolean not null default true,
    sort_order integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint social_links_platform_check check (
        platform in (
            'facebook', 'instagram', 'tiktok', 'youtube', 'telegram',
            'threads', 'x', 'whatsapp', 'discord', 'github', 'linkedin'
        )
    ),
    constraint social_links_url_https_check check (url ~ '^https:\/\/')
);

comment on table public.social_links is
    'CMS-managed set of external social links shown in the public footer.';

-- Stamp updated_at on changes.
create trigger trg_social_links_updated_at
    before update on public.social_links
    for each row execute function public.set_updated_at();

alter table public.social_links enable row level security;

-- Public roles may read only active links.
create policy "social_links_select_public" on public.social_links
    for select
    to anon, authenticated
    using (is_active = true);

-- Admin-only full read + writes (gated on public.is_admin(), 0006).
create policy "social_links_select_admin" on public.social_links
    for select
    to authenticated
    using (public.is_admin());

create policy "social_links_insert_admin" on public.social_links
    for insert
    to authenticated
    with check (public.is_admin());

create policy "social_links_update_admin" on public.social_links
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

create policy "social_links_delete_admin" on public.social_links
    for delete
    to authenticated
    using (public.is_admin());

-- ============================================================================
-- 3. Grants (make the policies reachable; nothing broadened)
-- ============================================================================

-- Public read for site identity: only the public columns the site reads.
grant select (id, site_name, tagline, description, default_language, logo_path, logo_dark_path)
    on public.site_settings to anon, authenticated;

-- Admin writes for the editable settings fields. No DELETE — the singleton
-- settings row is never deleted.
grant update (site_name, tagline, description, default_language)
    on public.site_settings to authenticated;

grant insert (site_name, tagline, description, default_language, logo_path, logo_dark_path)
    on public.site_settings to authenticated;

-- Social links: public SELECT reads active rows via RLS; admins get full CRUD
-- (insert/update/delete) reached through the is_admin() policies.
grant select on public.social_links to anon, authenticated;
grant insert, update, delete on public.social_links to authenticated;
