-- ============================================================================
-- 0027_add_social_platforms.sql
--
-- Extend the social platform catalog with platforms relevant to Algerian users:
-- viber, 1Tik, and wesh.
--
-- This relaxes the social_links_platform_check constraint created in 0026 so
-- admins can store links for the newly supported platforms. Strictly additive:
-- all previously allowed platforms remain allowed, RLS is untouched, and no
-- grant is broadened.
-- ============================================================================

alter table public.social_links
    drop constraint social_links_platform_check;

alter table public.social_links
    add constraint social_links_platform_check check (
        platform in (
            'facebook', 'instagram', 'tiktok', 'youtube', 'telegram',
            'threads', 'x', 'whatsapp', 'discord', 'github', 'linkedin',
            'viber', '1tik', 'wesh'
        )
    );