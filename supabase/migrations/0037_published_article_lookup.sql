-- ============================================================================
-- 0037_published_article_lookup.sql
--
-- Efficient, database-level single-article lookup by slug + language.
--
-- PROBLEM
--   The PostgREST embedded filter on a to-many relation
--   (article_translations.slug + language_code) proved unreliable, so the
--   frontend fell back to fetching ALL published articles and resolving the
--   slug in JavaScript (an O(N) full read on every article page).
--
-- FIX
--   Provide get_published_article_by_slug(p_slug, p_lang) returning a JSONB
--   document for exactly one published article — the translation whose slug
--   matches in the requested language, with the nested author/category/tags and
--   cover media joined and filtered to that language. The frontend maps the
--   JSON to its existing PublicArticle shape.
--
--   Only published, non-archived articles are returned (status = 'published').
--   RLS still applies (the function runs with the caller's privileges), so anon
--   callers see only what the public policies allow.
--
-- ADDITIVE + NON-DESTRUCTIVE.
-- ============================================================================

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

-- Allow anonymous and authenticated callers to use it.
grant execute on function public.get_published_article_by_slug(text, text) to anon, authenticated;


