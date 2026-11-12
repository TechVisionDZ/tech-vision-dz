-- ============================================================================
-- 0080_expand_social_platforms.sql
--
-- Extend the social platform catalog with additional global platforms:
-- snapchat, reddit, vk, okru, weibo, rednote, imo, bluesky, and linktree.
--
-- The API surface accepts these identifiers (src/lib/supabase/types.ts) and the
-- admin exposes them (SOCIAL_PLATFORMS), but public.social_links has enforced
-- its allowed values since 0026/0027. Without relaxing that constraint every
-- insert/update for a new platform would fail with a check violation, so this
-- migration is required for the feature to work.
--
-- Strictly additive: all previously allowed platforms remain allowed, RLS is
-- untouched, and no grant is broadened.
-- ============================================================================

alter table public.social_links
    drop constraint social_links_platform_check;

alter table public.social_links
    add constraint social_links_platform_check check (
        platform in (
            'facebook', 'instagram', 'tiktok', 'youtube', 'telegram',
            'threads', 'x', 'whatsapp', 'discord', 'github', 'linkedin',
            'viber', '1tik', 'wesh',
            'snapchat', 'reddit', 'vk', 'okru', 'weibo', 'rednote',
            'imo', 'bluesky', 'linktree'
        )
    );