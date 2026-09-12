-- =============================================================================
-- Migration 0060: Affiliate Link Slug Resolver
-- =============================================================================
-- Adds the public-safe counterpart to the download system's slug resolver
-- (migration 0054). The published article document already exposes
-- articles.affiliate_link_id (a UUID) but NOT the link slug, so the public
-- article page could not build a /go/{slug}?article={id} CTA without a way
-- to go from id -> slug.
--
-- get_affiliate_link_slug() mirrors get_download_link_slug() from 0054:
--   - SECURITY DEFINER, set search_path = '' (fully schema-qualified refs)
--   - returns ONLY id + slug of an ACTIVE link (both are already public
--     surface); resolves to NULL for paused/archived/missing links
--   - never reads destination_url, program metadata, commission info, or any
--     other sensitive field
--   - the ONLY public read path for affiliate_links remains SECURITY DEFINER
--     RPCs — NO public SELECT policy is added and none is weakened
--   - execute is revoked from public and granted to anon + authenticated,
--     matching the project's RPC convention
--
-- No tables, RLS policies, storage policies, or existing functions are
-- modified. get_published_article_by_slug is untouched.
-- =============================================================================

-- ---- SECURITY DEFINER: get_affiliate_link_slug ------------------------------
-- Public-safe slug lookup for the article page CTA. Resolves an affiliate
-- link id into ONLY (id, slug) for an ACTIVE link; anything else returns NULL
-- and the caller renders no CTA.

create or replace function public.get_affiliate_link_slug(p_link_id uuid)
returns table (link_id uuid, slug text)
language sql stable security definer
set search_path = ''
as $$
  select al.id, al.slug
  from public.affiliate_links al
  where al.id = p_link_id
    and al.status = 'active'
  limit 1;
$$;

revoke execute on function public.get_affiliate_link_slug(uuid) from public;
grant execute on function public.get_affiliate_link_slug(uuid) to anon, authenticated;