-- =============================================================================
-- Migration 0054: Download Redirect Links and Click Tracking
-- =============================================================================
-- Adds a separable download-redirect system (DZ software downloads) that hides
-- the real destination URL behind internal /go/d/{slug} links:
--   - download_links: admin-managed slug -> destination URL registry
--   - download_clicks: minimal click log (no PII — no IP/visitor tracking)
--
-- Security:
--   - No public INSERT/UPDATE/DELETE on either table
--   - NO public SELECT policy on download_links (destination_url is never
--     readable through REST; mirrors the affiliate posture exactly)
--   - /go/d/{slug} resolves ONLY through the hardened SECURITY DEFINER
--     function get_download_link_by_slug()
--   - Click recording only via the hardened SECURITY DEFINER function
--     record_download_click()
--   - The public article document exposes only the link slug (never the
--     destination) via the nested SECURITY DEFINER get_download_link_slug()
-- =============================================================================

-- ---- Tables -----------------------------------------------------------------

create table public.download_links (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  slug            text not null unique,
  destination_url text not null,
  status          text not null default 'active'
                    check (status in ('active', 'paused', 'archived')),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- Scheme allowlist at the DB: blocks javascript: / data: / vbscript: etc.
  -- (Immutable CHECK — no volatile calls — so it is a legal table constraint.)
  constraint download_links_scheme_whitelist
    check (destination_url ~* '^https?://')
);

comment on table public.download_links is 'Download redirect registry — admin-managed, no public SELECT.';

create table public.download_clicks (
  id               uuid primary key default gen_random_uuid(),
  download_link_id uuid not null references public.download_links(id) on delete cascade,
  article_id       uuid references public.articles(id) on delete set null,
  created_at       timestamptz not null default now()
);

comment on table public.download_clicks is 'Minimal download click log — written only via SECURITY DEFINER, no public INSERT/SELECT.';

-- ---- Indexes ----------------------------------------------------------------

create index download_links_status_idx
  on public.download_links (status);

create index download_clicks_link_id_idx
  on public.download_clicks (download_link_id);

create index download_clicks_article_id_idx
  on public.download_clicks (article_id);

create index download_clicks_created_at_idx
  on public.download_clicks (created_at);

-- ---- updated_at trigger (reuse existing pattern) ----------------------------

create trigger trg_download_links_updated_at
  before update on public.download_links
  for each row execute function public.set_updated_at();

-- ---- RLS --------------------------------------------------------------------

alter table public.download_links  enable row level security;
alter table public.download_clicks enable row level security;

-- download_links: admin-only CRUD — NO public SELECT policy
-- The public /go/d/{slug} flow resolves links exclusively through the
-- SECURITY DEFINER function get_download_link_by_slug().
create policy download_links_select_admin
  on public.download_links for select
  using (public.is_admin());

create policy download_links_insert_admin
  on public.download_links for insert
  with check (public.is_admin());

create policy download_links_update_admin
  on public.download_links for update
  using (public.is_admin())
  with check (public.is_admin());

create policy download_links_delete_admin
  on public.download_links for delete
  using (public.is_admin());

-- download_clicks: admin SELECT only — no INSERT policy (written via SECURITY DEFINER)
create policy download_clicks_select_admin
  on public.download_clicks for select
  using (public.is_admin());

-- ---- Grants -----------------------------------------------------------------

grant select, insert, update, delete
  on public.download_links to authenticated;

grant select
  on public.download_clicks to authenticated;

-- ---- SECURITY DEFINER: get_download_link_by_slug ----------------------------
-- Resolves an active download link by slug for the public /go/d/{slug} flow.
-- Returns only the link_id and destination_url — nothing else.
-- If the link is not found or inactive, returns NULL.

create or replace function public.get_download_link_by_slug(p_slug text)
returns table (link_id uuid, destination_url text)
language sql stable security definer
set search_path = ''
as $$
  select dl.id, dl.destination_url
  from public.download_links dl
  where dl.slug = p_slug
    and dl.status = 'active'
  limit 1;
$$;

revoke execute on function public.get_download_link_by_slug(text) from public;
grant execute on function public.get_download_link_by_slug(text) to anon, authenticated;

-- ---- SECURITY DEFINER: get_download_link_slug -------------------------------
-- Public-safe slug lookup used INSIDE get_published_article_by_slug so the
-- article document can render /go/d/{slug} buttons without ever exposing the
-- destination_url and without requiring a public SELECT policy on
-- download_links (which would leak destination_url to logged-in visitors).
-- Returns only id + slug of an ACTIVE link (both are already public surface).

create or replace function public.get_download_link_slug(p_link_id uuid)
returns table (link_id uuid, slug text)
language sql stable security definer
set search_path = ''
as $$
  select dl.id, dl.slug
  from public.download_links dl
  where dl.id = p_link_id
    and dl.status = 'active'
  limit 1;
$$;

revoke execute on function public.get_download_link_slug(uuid) from public;
grant execute on function public.get_download_link_slug(uuid) to anon, authenticated;

-- ---- SECURITY DEFINER: record_download_click --------------------------------
-- Records a click for an active download link. Returns true only if the link
-- was found, active, and the click was recorded. Returns false otherwise —
-- never raises on invalid input.

create or replace function public.record_download_click(
  p_link_id uuid,
  p_article_id uuid default null
)
returns boolean
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_active boolean;
begin
  if p_link_id is null then
    return false;
  end if;

  -- Validate the link exists and is active
  select (dl.status = 'active')
  into v_active
  from public.download_links dl
  where dl.id = p_link_id;

  if not found or v_active is not true then
    return false;
  end if;

  insert into public.download_clicks (download_link_id, article_id)
  values (p_link_id, p_article_id);

  return true;
end;
$$;

revoke execute on function public.record_download_click(uuid, uuid) from public;
grant execute on function public.record_download_click(uuid, uuid) to anon, authenticated;

-- ---- Add download_link_id to articles (nullable) ----------------------------

alter table public.articles
  add column download_link_id uuid references public.download_links(id) on delete set null;

-- Allow admins to update the new column
grant update (download_link_id) on public.articles to authenticated;

-- ---- Extend get_published_article_by_slug to expose download_link -----------
-- ADDITIVE: recreates the 0053 function with an extra download_link field so
-- the public article page can render the /go/d/{slug} button. The nested
-- SECURITY DEFINER get_download_link_slug() returns the slug for an ACTIVE
-- link without exposing the destination and without a public SELECT policy.
-- Only published articles are returned (unchanged); the function still runs
-- with the caller's privileges (RLS respected) and returns only public-safe
-- fields (download_link is null for paused/archived/missing links).

create or replace function public.get_published_article_by_slug(
    p_slug text,
    p_lang text default 'ar'
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select jsonb_build_object(
        'id', a.id,
        'status', a.status,
        'featured', a.featured,
        'published_at', a.published_at,
        'reading_time_minutes', a.reading_time_minutes,
        'views_count', a.views_count,
        'author_id', a.author_id,
        'category_id', a.category_id,
        'affiliate_link_id', a.affiliate_link_id,
        'download_link', (
            select case
                when dl.link_id is not null then
                    jsonb_build_object('id', dl.link_id, 'slug', dl.slug)
                else null
            end
            from public.get_download_link_slug(a.download_link_id) dl
        ),
        'translation', jsonb_build_object(
            'language_code', at_.language_code,
            'title', at_.title,
            'slug', at_.slug,
            'excerpt', at_.excerpt,
            'body', at_.body,
            'seo_title', at_.seo_title,
            'meta_description', at_.meta_description,
            'keywords', at_.keywords
        ),
        'author', case when au.id is not null then jsonb_build_object(
            'id', au.id,
            'slug', au.slug,
            'avatar_url', au.avatar_url,
            'name', autr.display_name,
            'bio', autr.bio
        ) else null end,
        'category', case when ca.id is not null then jsonb_build_object(
            'id', ca.id,
            'slug', catr.slug,
            'name', catr.name,
            'description', catr.description
        ) else null end,
        'tags', coalesce((
            select jsonb_agg(jsonb_build_object(
                'id', t.id,
                'slug', ttr.slug,
                'label', ttr.label
            ) order by t.sort_order)
            from public.article_tags atg
            join public.tags t on t.id = atg.tag_id
            join public.tag_translations ttr
              on ttr.tag_id = t.id and ttr.language_code = p_lang
            where atg.article_id = a.id
        ), '[]'::jsonb),
        'cover', (
            select jsonb_build_object(
                'storage_path', m.storage_path,
                'bucket', m.bucket,
                'alt', m.alt_text
            )
            from public.article_media am
            join public.media m on m.id = am.media_id
            where am.article_id = a.id and am.role = 'cover'
            limit 1
        )
    )
    from public.articles a
    join public.article_translations at_
      on at_.article_id = a.id
     and at_.language_code = p_lang
     and at_.slug = p_slug
    left join public.authors au on au.id = a.author_id
    left join public.author_translations autr
      on autr.author_id = au.id and autr.language_code = p_lang
    left join public.categories ca on ca.id = a.category_id
    left join public.category_translations catr
      on catr.category_id = ca.id and catr.language_code = p_lang
    where a.status = 'published'
    limit 1
$$;

grant execute on function public.get_published_article_by_slug(text, text) to anon, authenticated;