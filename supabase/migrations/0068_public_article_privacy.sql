-- ============================================================================
-- 0068_public_article_privacy.sql
--
-- Make article view statistics an ADMIN-ONLY concern at the database layer.
--
-- PROBLEM
--   `articles.views_count` is internal audience statistics. It was nevertheless
--   readable by every anonymous client:
--     1. migration 0019 granted TABLE-level `select` on public.articles to anon,
--        so any hand-written PostgREST call could fetch the live counter;
--     2. the four public article RPCs (0037/0059 get_published_article_by_slug,
--        0052 get_published_article_cards_by_{category,author,tag}) emitted the
--        counter in their JSONB payloads, so it was serialized into the SPA on
--        every public article and listing request.
--   The frontend also rendered it ("مشاهدة") in the article byline, which is a
--   presentation concern fixed separately in src/components/ArticleView.tsx.
--
-- FIX (access control, not cosmetic)
--   1. Recreate the four public article RPCs WITHOUT the counter. Because they
--      are SECURITY INVOKER (caller-privileged) their bodies are re-checked
--      against the caller's column privileges, so the column must be dropped
--      from the document as well as from the table grant.
--   2. Replace the table-level `select` grant to anon with an EXPLICIT column
--      allow-list that omits `views_count` (and `scheduled_for`, the other
--      internal publishing column). This mirrors the existing precedent in
--      0042 (`revoke select on table public.authors from anon`).
--
-- WHAT IS DELIBERATELY NOT TOUCHED
--   * No column is dropped and no row is deleted: views_count and
--     published_at keep every historical value. Nothing resets statistics.
--   * No counting logic changes: increment_article_views (0036) is
--     SECURITY DEFINER, so view tracking keeps working unchanged for anon and
--     authenticated callers even though they can no longer read the column.
--   * `published_at` stays anon-readable. It is required for public feed
--     ordering (.order('published_at'), the card RPC ORDER BY), for the
--     build-time sitemap (scripts/generate-sitemap.mjs) and OG generator
--     (scripts/generate-og.mjs, `article:published_time`), and for the
--     NewsArticle `datePublished` JSON-LD. It is SEO/system data, not
--     admin-only data, and hiding it is a UI concern.
--   * `authenticated` keeps the table-level grant from 0019. The admin
--     dashboard reads views_count / published_at / scheduled_for through the
--     authenticated role, and Postgres has no separate "admin" role, so
--     narrowing anon cannot take admin data away.
--
-- MAINTENANCE NOTE
--   The anon grant below is an allow-list, so it fails CLOSED: any column added
--   to public.articles later is invisible to the public client until a new
--   migration extends this list. That is the intended behaviour for internal
--   columns; add public columns to the list explicitly when they are needed.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Public article RPCs stop emitting views_count / viewsCount
-- ---------------------------------------------------------------------------
-- Same signature, volatility, search_path and subqueries as the 0059 / 0052
-- definitions. Only the counter key is removed from the returned documents.
-- (0052 additionally never emitted body/seo/video/software/download payload;
-- that field reduction is preserved verbatim.)

create or replace function public.get_published_article_by_slug(
    p_slug text,
    p_lang text default 'arq'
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
        ),
        'video', case
            when a.video_url is not null and btrim(a.video_url) <> '' then jsonb_build_object(
                'kind', 'embed',
                'url', a.video_url
            )
            else (
                select jsonb_build_object(
                    'kind', 'upload',
                    'storage_path', m.storage_path,
                    'bucket', m.bucket
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = a.id and am.role = 'video'
                order by am.sort_order, am.created_at
                limit 1
            )
        end,
        'software', case
            when a.software_name is not null and btrim(a.software_name) <> '' then jsonb_build_object(
                'name', a.software_name,
                'version', a.software_version,
                'download_url', a.download_url
            )
            else null
        end,
        'download', (
            select jsonb_build_object(
                'storage_path', m.storage_path,
                'bucket', m.bucket,
                'original_name', m.original_name
            )
            from public.article_media am
            join public.media m on m.id = am.media_id
            where am.article_id = a.id and am.role = 'download'
            order by am.sort_order, am.created_at
            limit 1
        )
    )
    from public.articles a
    join public.article_translations at_
      on at_.article_id = a.id
     and at_.language_code = p_lang
     and at_.status = 'completed'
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

create or replace function public.get_published_article_cards_by_category(
    p_slug text,
    p_lang text default 'ar'
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select coalesce(jsonb_agg(
        jsonb_build_object(
            'id', a.id,
            'slug', at_.slug,
            'title', at_.title,
            'excerpt', at_.excerpt,
            'publishedAt', a.published_at,
            'featured', a.featured,
            'readingTimeMinutes', a.reading_time_minutes,
            'category', jsonb_build_object(
                'id', ca.id,
                'slug', catr.slug,
                'name', catr.name,
                'description', catr.description
            ),
            'author', case when au.id is not null then (
                select jsonb_build_object(
                    'id', au.id,
                    'slug', autr.slug,
                    'name', autr.display_name,
                    'avatarUrl', au.avatar_url
                )
                from public.author_translations autr
                where autr.author_id = au.id
                order by (autr.language_code = p_lang) desc, autr.language_code
                limit 1
            ) else null end,
            'tags', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'id', t.id,
                    'slug', best.slug,
                    'label', best.label
                ) order by t.sort_order)
                from public.article_tags atg
                join public.tags t on t.id = atg.tag_id
                join lateral (
                    select ttr.slug, ttr.label
                    from public.tag_translations ttr
                    where ttr.tag_id = t.id
                    order by (ttr.language_code = p_lang) desc, ttr.language_code
                    limit 1
                ) best on true
                where atg.article_id = a.id
            ), '[]'::jsonb),
            'cover', (
                select jsonb_build_object(
                    'storagePath', m.storage_path,
                    'bucket', m.bucket,
                    'alt', m.alt_text
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = a.id and am.role = 'cover'
                order by am.sort_order, am.created_at
                limit 1
            )
        ) order by a.published_at desc, a.id
    ), '[]'::jsonb)
    from public.articles a
    join public.article_translations at_
      on at_.article_id = a.id
     and at_.language_code = p_lang
    join public.categories ca on ca.id = a.category_id
    join public.category_translations catr
      on catr.category_id = ca.id
     and catr.language_code = p_lang
     and catr.slug = p_slug
    left join public.authors au on au.id = a.author_id
    where a.status = 'published'
$$;

create or replace function public.get_published_article_cards_by_author(
    p_slug text,
    p_lang text default 'ar'
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select coalesce(jsonb_agg(
        jsonb_build_object(
            'id', a.id,
            'slug', at_.slug,
            'title', at_.title,
            'excerpt', at_.excerpt,
            'publishedAt', a.published_at,
            'featured', a.featured,
            'readingTimeMinutes', a.reading_time_minutes,
            'category', case when ca.id is not null then (
                select jsonb_build_object(
                    'id', ca.id,
                    'slug', catr.slug,
                    'name', catr.name,
                    'description', catr.description
                )
                from public.category_translations catr
                where catr.category_id = ca.id
                order by (catr.language_code = p_lang) desc, catr.language_code
                limit 1
            ) else null end,
            'author', jsonb_build_object(
                'id', au.id,
                'slug', autr.slug,
                'name', autr.display_name,
                'avatarUrl', au.avatar_url
            ),
            'tags', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'id', t.id,
                    'slug', best.slug,
                    'label', best.label
                ) order by t.sort_order)
                from public.article_tags atg
                join public.tags t on t.id = atg.tag_id
                join lateral (
                    select ttr.slug, ttr.label
                    from public.tag_translations ttr
                    where ttr.tag_id = t.id
                    order by (ttr.language_code = p_lang) desc, ttr.language_code
                    limit 1
                ) best on true
                where atg.article_id = a.id
            ), '[]'::jsonb),
            'cover', (
                select jsonb_build_object(
                    'storagePath', m.storage_path,
                    'bucket', m.bucket,
                    'alt', m.alt_text
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = a.id and am.role = 'cover'
                order by am.sort_order, am.created_at
                limit 1
            )
        ) order by a.published_at desc, a.id
    ), '[]'::jsonb)
    from public.articles a
    join public.article_translations at_
      on at_.article_id = a.id
     and at_.language_code = p_lang
    join public.authors au on au.id = a.author_id
    join public.author_translations autr
      on autr.author_id = au.id
     and autr.language_code = p_lang
     and autr.slug = p_slug
    left join public.categories ca on ca.id = a.category_id
    where a.status = 'published'
$$;

create or replace function public.get_published_article_cards_by_tag(
    p_slug text,
    p_lang text default 'ar'
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    select coalesce(jsonb_agg(
        jsonb_build_object(
            'id', a.id,
            'slug', at_.slug,
            'title', at_.title,
            'excerpt', at_.excerpt,
            'publishedAt', a.published_at,
            'featured', a.featured,
            'readingTimeMinutes', a.reading_time_minutes,
            'category', case when ca.id is not null then (
                select jsonb_build_object(
                    'id', ca.id,
                    'slug', catr.slug,
                    'name', catr.name,
                    'description', catr.description
                )
                from public.category_translations catr
                where catr.category_id = ca.id
                order by (catr.language_code = p_lang) desc, catr.language_code
                limit 1
            ) else null end,
            'author', case when au.id is not null then (
                select jsonb_build_object(
                    'id', au.id,
                    'slug', autr.slug,
                    'name', autr.display_name,
                    'avatarUrl', au.avatar_url
                )
                from public.author_translations autr
                where autr.author_id = au.id
                order by (autr.language_code = p_lang) desc, autr.language_code
                limit 1
            ) else null end,
            'tags', coalesce((
                select jsonb_agg(jsonb_build_object(
                    'id', t.id,
                    'slug', best.slug,
                    'label', best.label
                ) order by t.sort_order)
                from public.article_tags atg
                join public.tags t on t.id = atg.tag_id
                join lateral (
                    select ttr.slug, ttr.label
                    from public.tag_translations ttr
                    where ttr.tag_id = t.id
                    order by (ttr.language_code = p_lang) desc, ttr.language_code
                    limit 1
                ) best on true
                where atg.article_id = a.id
            ), '[]'::jsonb),
            'cover', (
                select jsonb_build_object(
                    'storagePath', m.storage_path,
                    'bucket', m.bucket,
                    'alt', m.alt_text
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = a.id and am.role = 'cover'
                order by am.sort_order, am.created_at
                limit 1
            )
        ) order by a.published_at desc, a.id
    ), '[]'::jsonb)
    from public.articles a
    join public.article_translations at_
      on at_.article_id = a.id
     and at_.language_code = p_lang
    left join public.authors au on au.id = a.author_id
    left join public.categories ca on ca.id = a.category_id
    where a.status = 'published'
      and exists (
          select 1
          from public.article_tags atg
          join public.tags t on t.id = atg.tag_id
          join public.tag_translations ttr
            on ttr.tag_id = t.id
           and ttr.language_code = p_lang
           and ttr.slug = p_slug
          where atg.article_id = a.id
      )
$$;

-- Execute grants restated explicitly (preserved by create or replace, kept
-- visible so the public surface of each function is auditable in one file).
grant execute on function public.get_published_article_by_slug(text, text) to anon, authenticated;
grant execute on function public.get_published_article_cards_by_category(text, text) to anon, authenticated;
grant execute on function public.get_published_article_cards_by_author(text, text) to anon, authenticated;
grant execute on function public.get_published_article_cards_by_tag(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Anonymous clients get an explicit column allow-list on public.articles
-- ---------------------------------------------------------------------------
-- Replaces the blanket grant from 0019. Omitted on purpose:
--   views_count   internal audience statistics (admin-only)
--   scheduled_for internal publish-scheduling state (admin-only)
-- Everything else the public client legitimately needs is listed: the public
-- query layer (articleSelect + .order('published_at')), the four RPCs above,
-- and the two build-time generators (scripts/generate-sitemap.mjs,
-- scripts/generate-og.mjs) which run with the publishable/anon key.
revoke select on table public.articles from anon;

grant select (
    id,
    status,
    author_id,
    category_id,
    featured,
    published_at,
    reading_time_minutes,
    created_at,
    updated_at,
    video_url,
    software_name,
    software_version,
    download_url,
    affiliate_link_id,
    download_link_id
) on public.articles to anon;

-- The authenticated role keeps the 0019 table-level grant, so the admin
-- dashboard (which authenticates as `authenticated` and is gated by
-- is_admin()/RLS) still reads views_count, published_at and scheduled_for.
