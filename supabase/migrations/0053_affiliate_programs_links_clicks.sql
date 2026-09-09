-- =============================================================================
-- Migration 0053: Affiliate Programs, Links, and Click Tracking
-- =============================================================================
-- Adds infrastructure for future affiliate/referral marketing:
--   - affiliate_programs: manage affiliate programs/networks
--   - affiliate_links: trackable links tied to programs
--   - affiliate_clicks: minimal click tracking (no PII)
--
-- Security:
--   - No public INSERT/UPDATE/DELETE on any affiliate table
--   - Public read of affiliate_links is intentionally blocked (no SELECT policy)
--   - /go/{slug} resolution uses a hardened SECURITY DEFINER function only
--   - Click recording uses a hardened SECURITY DEFINER function only
-- =============================================================================

-- ---- Tables -----------------------------------------------------------------

create table public.affiliate_programs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  network     text,
  type        text not null default 'affiliate'
                check (type in ('affiliate', 'referral', 'cpa')),
  status      text not null default 'active'
                check (status in ('active', 'paused', 'archived')),
  website_url text not null,
  description text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.affiliate_programs is 'Phase 1 affiliate program registry — admin-managed, no public access.';

create table public.affiliate_links (
  id              uuid primary key default gen_random_uuid(),
  program_id      uuid not null references public.affiliate_programs(id) on delete cascade,
  name            text not null,
  slug            text not null unique,
  destination_url text not null,
  status          text not null default 'active'
                    check (status in ('active', 'paused', 'archived')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.affiliate_links is 'Trackable affiliate links — slug resolves via SECURITY DEFINER only, no public SELECT.';

create table public.affiliate_clicks (
  id                uuid primary key default gen_random_uuid(),
  affiliate_link_id uuid not null references public.affiliate_links(id) on delete cascade,
  article_id        uuid references public.articles(id) on delete set null,
  created_at        timestamptz not null default now()
);

comment on table public.affiliate_clicks is 'Minimal click log — written only via SECURITY DEFINER, no public INSERT/SELECT.';

-- ---- Indexes ----------------------------------------------------------------

create index affiliate_links_program_id_idx
  on public.affiliate_links (program_id);

create index affiliate_links_status_idx
  on public.affiliate_links (status);

create index affiliate_clicks_link_id_idx
  on public.affiliate_clicks (affiliate_link_id);

create index affiliate_clicks_article_id_idx
  on public.affiliate_clicks (article_id);

create index affiliate_clicks_created_at_idx
  on public.affiliate_clicks (created_at);

-- ---- updated_at trigger (reuse existing pattern) ----------------------------

create trigger trg_affiliate_programs_updated_at
  before update on public.affiliate_programs
  for each row execute function public.set_updated_at();

create trigger trg_affiliate_links_updated_at
  before update on public.affiliate_links
  for each row execute function public.set_updated_at();

-- ---- RLS --------------------------------------------------------------------

alter table public.affiliate_programs enable row level security;
alter table public.affiliate_links    enable row level security;
alter table public.affiliate_clicks   enable row level security;

-- affiliate_programs: admin-only CRUD
create policy affiliate_programs_select_admin
  on public.affiliate_programs for select
  using (public.is_admin());

create policy affiliate_programs_insert_admin
  on public.affiliate_programs for insert
  with check (public.is_admin());

create policy affiliate_programs_update_admin
  on public.affiliate_programs for update
  using (public.is_admin())
  with check (public.is_admin());

create policy affiliate_programs_delete_admin
  on public.affiliate_programs for delete
  using (public.is_admin());

-- affiliate_links: admin-only CRUD — NO public SELECT policy
-- The public /go/{slug} flow resolves links exclusively through the
-- SECURITY DEFINER function get_affiliate_link_by_slug().
create policy affiliate_links_select_admin
  on public.affiliate_links for select
  using (public.is_admin());

create policy affiliate_links_insert_admin
  on public.affiliate_links for insert
  with check (public.is_admin());

create policy affiliate_links_update_admin
  on public.affiliate_links for update
  using (public.is_admin())
  with check (public.is_admin());

create policy affiliate_links_delete_admin
  on public.affiliate_links for delete
  using (public.is_admin());

-- affiliate_clicks: admin SELECT only — no INSERT policy (written via SECURITY DEFINER)
create policy affiliate_clicks_select_admin
  on public.affiliate_clicks for select
  using (public.is_admin());

-- ---- Grants -----------------------------------------------------------------

grant select, insert, update, delete
  on public.affiliate_programs to authenticated;

grant select, insert, update, delete
  on public.affiliate_links to authenticated;

grant select
  on public.affiliate_clicks to authenticated;

-- ---- SECURITY DEFINER: get_affiliate_link_by_slug ---------------------------
-- Resolves an active affiliate link by slug for the public /go/{slug} flow.
-- Returns only the link_id and destination_url — nothing else.
-- If the link is not found or inactive, returns NULL.

create or replace function public.get_affiliate_link_by_slug(p_slug text)
returns table (link_id uuid, destination_url text)
language sql stable security definer
set search_path = ''
as $$
  select al.id, al.destination_url
  from public.affiliate_links al
  where al.slug = p_slug
    and al.status = 'active'
  limit 1;
$$;

revoke execute on function public.get_affiliate_link_by_slug(text) from public;
grant execute on function public.get_affiliate_link_by_slug(text) to anon, authenticated;

-- ---- SECURITY DEFINER: record_affiliate_click -------------------------------
-- Records a click for an active affiliate link. Returns true only if the
-- link was found, active, and the click was recorded. Returns false
-- otherwise — never raises on invalid input.

create or replace function public.record_affiliate_click(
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
  select (al.status = 'active')
  into v_active
  from public.affiliate_links al
  where al.id = p_link_id;

  if not found or v_active is not true then
    return false;
  end if;

  insert into public.affiliate_clicks (affiliate_link_id, article_id)
  values (p_link_id, p_article_id);

  return true;
end;
$$;

revoke execute on function public.record_affiliate_click(uuid, uuid) from public;
grant execute on function public.record_affiliate_click(uuid, uuid) to anon, authenticated;

-- ---- Add affiliate_link_id to articles (nullable, Phase 1) ------------------

alter table public.articles
  add column affiliate_link_id uuid references public.affiliate_links(id) on delete set null;

-- Allow admins to update the new column
grant update (affiliate_link_id) on public.articles to authenticated;

-- ---- Extend get_published_article_by_slug to expose affiliate_link_id --------
-- ADDITIVE: recreates the 0037 function with the extra affiliate_link_id field so
-- the public article page can detect affiliate links and render the disclosure.
-- Only published articles are returned (unchanged). The function still runs with
-- the caller's privileges (RLS respected) and returns only the public-safe field.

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
