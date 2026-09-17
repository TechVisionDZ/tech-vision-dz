-- ============================================================================
-- 0059_restore_published_article_extras.sql
--
-- Restore the return keys that migration 0056 dropped when it recreated
-- public.get_published_article_by_slug: `video`, `software`, `download`,
-- `download_link` and `affiliate_link_id`. The published-article page renders
-- these (ArticleView video block, software download block, internal download
-- button, affiliate disclosure); they were silently absent after 0056.
--
-- This is a pure `CREATE OR REPLACE FUNCTION`. Behavior of the current 0056
-- definition is preserved unchanged for the existing keys:
--   - signature (p_slug text, p_lang text default 'arq')
--   - `status = 'completed'` translation filter
--   - translation / author / category / tags / cover subqueries
--   - language sql stable, set search_path = '', security invoker (RLS kept)
--   - nested SECURITY DEFINER get_download_link_slug() for the public-safe
--     download_link slug (never the destination_url)
--
-- The restored subqueries are re-used verbatim:
--   - affiliate_link_id / download_link / video / software  -> migration 0055
--   - download (uploaded-file media, role='download')        -> migration 0039
--
-- No tables, RLS policies, storage policies, or helper functions are touched.
-- ============================================================================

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

-- Keep the anonymous/authenticated execute grant (explicit re-statement;
-- preserved automatically by create or replace).
grant execute on function public.get_published_article_by_slug(text, text) to anon, authenticated;