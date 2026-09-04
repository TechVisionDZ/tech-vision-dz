-- ============================================================================
-- 0052_article_listing_cards.sql
--
-- Database-side article-card lookups for the public category / author / tag
-- listing pages (Phase M2).
--
-- PROBLEM
--   getPublishedArticlesByCategory / getPublishedArticlesByAuthor /
--   getPublishedArticlesByTag (src/lib/supabase/queries/articles.ts) fetched
--   EVERY published article (full nested document, including article bodies,
--   seo fields and all media) via getPublishedArticles() and then filtered in
--   JavaScript. That payload scales O(total published corpus) per listing page
--   even though the cards only consume a small subset of fields.
--
-- FIX (additive, mirrors the established 0037/0039 single-article RPC)
--   Provide three caller-privileged RPCs that resolve the requested localized
--   slug through the correct translation table, filter status = 'published'
--   in SQL, and return only the article-card JSON the listing pages need.
--   No SECURITY DEFINER, no dynamic SQL, search_path pinned, objects fully
--   qualified, RLS respected (runs with the caller's privileges).
--
-- RESULT-SET PARITY (must match the previous JS-filtered behaviour exactly):
--   * An article is returned only if it has a translation in the requested
--     language (inner join on article_translations).
--   * category/author/tag slug matching uses the localized slug in the
--     requested language (never the canonical/base slug).
--   * Order is deterministic: jsonb_agg(... ORDER BY a.published_at DESC,
--     a.id) preserves the published_at DESC feed order (the JS queries used
--     .order('published_at', { ascending: false })).
--   * An article is returned at most once (EXISTS-based matching for tags;
--     inner joins are inherently de-duplicated per matched entity).
--   * Card labels use the requested-language translation, falling back to the
--     first (smallest language_code) translation when the requested language
--     is absent for a NON-matching nested entity (author/category/tags shown
--     on a card), matching the JS `.find(lang) ?? [0]` fallback.
--
--   FIELD REDUCTION: only the fields consumed by the ArticleCard / the
--   mapPublicArticle mapper are returned. Full body, seo fields, video /
--   software / download payload and non-cover media are omitted. `featured`,
--   `reading_time_minutes` and `views_count` are retained because
--   mapPublicArticle copies them into the public Article shape (parity).
--
-- ADDITIVE + NON-DESTRUCTIVE. Not applied yet (Phase M2 is author/review).
-- ============================================================================

-- ============================================================================
-- RPC 1: published article CARDS for a category (localized slug).
-- ============================================================================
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
            'viewsCount', a.views_count,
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

-- ============================================================================
-- RPC 2: published article CARDS for an author (localized slug).
-- ============================================================================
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
            'viewsCount', a.views_count,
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

-- ============================================================================
-- RPC 3: published article CARDS for a tag (localized slug).
-- EXISTS-based matching guarantees an article appears at most once even when
-- it carries multiple tags matching the requested slug.
-- ============================================================================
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
            'viewsCount', a.views_count,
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

-- Allow anonymous and authenticated callers to use all three (matching the
-- grant convention in migrations 0037/0039). This follows the project's
-- established RPC grant style for public reads.
grant execute on function public.get_published_article_cards_by_category(text, text) to anon, authenticated;
grant execute on function public.get_published_article_cards_by_author(text, text) to anon, authenticated;
grant execute on function public.get_published_article_cards_by_tag(text, text) to anon, authenticated;