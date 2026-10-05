-- ============================================================================
-- 0070_article_listing_cards_paged.sql
--
-- Server-side pagination for the public category / author / tag listing pages.
--
-- PROBLEM
--   get_published_article_cards_by_{category,author,tag} (migration 0052,
--   narrowed by 0068) aggregate EVERY matching published article into a single
--   jsonb value with no limit:
--
--       select coalesce(jsonb_agg(
--           jsonb_build_object(...) order by a.published_at desc, a.id
--       ), '[]'::jsonb)
--       from public.articles a
--       ...
--       where a.status = 'published'
--
--   The browser then threw away everything except the requested 12 rows via
--   Array.prototype.slice(). For a category or tag holding 300 published
--   articles, every listing view transferred 300 cards to render 12, and the
--   database had to materialize all 300 JSON documents in memory first.
--
-- FIX (additive; the three existing functions are left untouched)
--   Three new caller-privileged functions that keep the exact matching and
--   ordering semantics of their predecessors but apply the window to the
--   ARTICLE ROWS before any JSON is built, and return { items, total }.
--
--   No SECURITY DEFINER, no dynamic SQL, search_path pinned, objects fully
--   qualified, RLS respected (runs with the caller's privileges).
--
-- RESULT-SET PARITY (identical to the 0052/0068 functions)
--   * An article is returned only if it has a translation in the requested
--     language (inner join on article_translations). No fallback is added for
--     the article's own translation.
--   * category/author/tag slug matching uses the LOCALIZED slug in the
--     requested language (never the canonical base slug).
--   * Order is `a.published_at DESC, a.id`, unchanged.
--   * An article appears at most once: the article/translation join is 1:1 for
--     a fixed language_code, and tag matching stays EXISTS-based so an article
--     carrying several matching tags is still one card.
--   * Nested author/category labels keep the existing
--     `order by (language_code = p_lang) desc, language_code` fallback for a
--     non-matching nested entity, exactly as 0068 does.
--
-- DELIBERATE PAYLOAD REDUCTION vs 0068
--   * `tags` is NOT emitted. ArticleCard renders no tag field, so the per-card
--     jsonb_agg over article_tags -> tags -> tag_translations was a second
--     relation walk per row producing output nobody displayed.
--   * `video` is NOT emitted. The current category/author/tag cards do not show
--     a video badge; adding it would be a visible behavior change, which this
--     phase must not introduce.
--   * `views_count` stays excluded, as in 0068 (also blocked for anon by the
--     0068 column allow-list on public.articles).
--
--   Everything ArticleCard actually renders is kept: id, slug, title, excerpt,
--   publishedAt, featured, readingTimeMinutes, category metadata, author
--   metadata and cover metadata (role='cover', order by sort_order, created_at,
--   limit 1).
--
-- SECURITY
--   SECURITY INVOKER (the default; no SECURITY DEFINER), `set search_path = ''`,
--   every object schema-qualified. Published/completed scoping therefore still
--   comes from RLS exactly as it does for the existing card RPCs:
--
--     public.articles              -> articles_select_public: status='published'
--     public.article_translations  -> article_translations_select_public:
--                                      status='completed' AND parent published
--     public.article_tags          -> article_tags_select_public: parent published
--     public.article_media / media -> public select policies, parent published
--
--   EXECUTE is granted to anon, authenticated only. No policy, table, column or
--   index object is created or altered.
--
-- PERFORMANCE
--   `matched` produces one row per article; `count(*) over()` is evaluated on
--   that unwindowed set so `total` is the FULL match count even when the page
--   itself is empty (deep link to ?page=99). The window (order + limit + offset)
--   is applied to `matched` before `docs` builds any JSON, so only the requested
--   page is ever serialized.
--
--   The final jsonb_agg repeats `order by published_at desc, id` explicitly.
--   `paged`'s ORDER BY does not bind the rows the aggregate consumes -- the
--   planner is free to feed the aggregate in any order -- so the sort key is
--   carried through `docs` and re-applied there, making the array order a
--   guarantee rather than an accident of the plan.
--
--   No new index is added. articles_status_published_at_idx (0011:54),
--   articles_author_id_idx / articles_category_id_idx (0011:58-59),
--   article_tags_article_id_idx / article_tags_tag_id_idx (0012:15-16) and
--   article_media_article_id_idx (0013:77) already serve these queries.
-- ============================================================================

-- ============================================================================
-- RPC 1: paginated published article CARDS for a category (localized slug).
-- ============================================================================
create or replace function public.get_published_article_cards_page_by_category(
    p_slug text,
    p_lang text default 'arq',
    p_limit integer default 12,
    p_offset integer default 0
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    with params as (
        select
            greatest(coalesce(p_limit, 12), 1) as lim,
            greatest(coalesce(p_offset, 0), 0) as off
    ),
    -- One row per matching article. The article_translations inner join on
    -- language_code is 1:1 for a fixed language, so this cannot duplicate rows.
    matched as (
        select
            a.id,
            a.published_at,
            a.featured,
            a.reading_time_minutes,
            ca.id as category_id,
            catr.slug as category_slug,
            catr.name as category_name,
            catr.description as category_description,
            au.id as author_id,
            au.avatar_url as author_avatar_url,
            at_.slug,
            at_.title,
            at_.excerpt,
            count(*) over () as total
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
    ),
    -- The window is applied to article ROWS, before any JSON is constructed.
    paged as (
        select m.*
        from matched m
        order by m.published_at desc, m.id
        limit (select lim from params)
        offset (select off from params)
    ),
    docs as (
        select
            p.published_at as published_at,
            p.id as id,
            jsonb_build_object(
            'id', p.id,
            'slug', p.slug,
            'title', p.title,
            'excerpt', p.excerpt,
            'publishedAt', p.published_at,
            'featured', p.featured,
            'readingTimeMinutes', p.reading_time_minutes,
            'category', jsonb_build_object(
                'id', p.category_id,
                'slug', p.category_slug,
                'name', p.category_name,
                'description', p.category_description
            ),
            'author', case when p.author_id is not null then (
                select jsonb_build_object(
                    'id', p.author_id,
                    'slug', autr.slug,
                    'name', autr.display_name,
                    'avatarUrl', p.author_avatar_url
                )
                from public.author_translations autr
                where autr.author_id = p.author_id
                order by (autr.language_code = p_lang) desc, autr.language_code
                limit 1
            ) else null end,
            'cover', (
                select jsonb_build_object(
                    'storagePath', m.storage_path,
                    'bucket', m.bucket,
                    'alt', m.alt_text
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = p.id and am.role = 'cover'
                order by am.sort_order, am.created_at
                limit 1
            )
        ) as doc
        from paged p
    )
    select jsonb_build_object(
        'items', coalesce((
            select jsonb_agg(d.doc order by d.published_at desc, d.id)
            from docs d
        ), '[]'::jsonb),
        -- max() guards the empty-page case: with no rows in the window, total
        -- would be NULL, but the full match count is still wanted.
        'total', coalesce((
            select max(pg.total) from paged pg
        ), (
            select max(m.total) from matched m
        ), 0)
    )
$$;

comment on function public.get_published_article_cards_page_by_category(text, text, integer, integer) is
    'Paginated public article cards for a category (localized slug). Same '
    'matching, ordering and nested-label fallback as '
    'get_published_article_cards_by_category, but the window is applied to '
    'article rows before JSON is built. Returns { items, total }. Omits tags '
    'and video, which these listing cards do not render. SECURITY INVOKER: '
    'published/completed scoping comes from RLS.';

-- ============================================================================
-- RPC 2: paginated published article CARDS for an author (localized slug).
-- ============================================================================
create or replace function public.get_published_article_cards_page_by_author(
    p_slug text,
    p_lang text default 'arq',
    p_limit integer default 12,
    p_offset integer default 0
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    with params as (
        select
            greatest(coalesce(p_limit, 12), 1) as lim,
            greatest(coalesce(p_offset, 0), 0) as off
    ),
    matched as (
        select
            a.id,
            a.published_at,
            a.featured,
            a.reading_time_minutes,
            au.id as author_id,
            au.avatar_url as author_avatar_url,
            autr.slug as author_slug,
            autr.display_name as author_name,
            ca.id as category_id,
            -- The lateral columns must be projected here: `docs` reads them as
            -- p.category_slug / p.category_name / p.category_description.
            catr.slug as category_slug,
            catr.name as category_name,
            catr.description as category_description,
            at_.slug,
            at_.title,
            at_.excerpt,
            count(*) over () as total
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
        -- Nested category label: requested language, else the smallest
        -- language_code, matching the 0068 by_author card payload.
        left join lateral (
            select catr.slug, catr.name, catr.description
            from public.category_translations catr
            where catr.category_id = ca.id
            order by (catr.language_code = p_lang) desc, catr.language_code
            limit 1
        ) catr on true
        where a.status = 'published'
    ),
    paged as (
        select m.*
        from matched m
        order by m.published_at desc, m.id
        limit (select lim from params)
        offset (select off from params)
    ),
    docs as (
        select
            p.published_at as published_at,
            p.id as id,
            jsonb_build_object(
            'id', p.id,
            'slug', p.slug,
            'title', p.title,
            'excerpt', p.excerpt,
            'publishedAt', p.published_at,
            'featured', p.featured,
            'readingTimeMinutes', p.reading_time_minutes,
            'category', case when p.category_slug is null then null else
                jsonb_build_object(
                    'id', p.category_id,
                    'slug', p.category_slug,
                    'name', p.category_name,
                    'description', p.category_description
                )
            end,
            'author', jsonb_build_object(
                'id', p.author_id,
                'slug', p.author_slug,
                'name', p.author_name,
                'avatarUrl', p.author_avatar_url
            ),
            'cover', (
                select jsonb_build_object(
                    'storagePath', m.storage_path,
                    'bucket', m.bucket,
                    'alt', m.alt_text
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = p.id and am.role = 'cover'
                order by am.sort_order, am.created_at
                limit 1
            )
        ) as doc
        from paged p
    )
    select jsonb_build_object(
        'items', coalesce((
            select jsonb_agg(d.doc order by d.published_at desc, d.id)
            from docs d
        ), '[]'::jsonb),
        'total', coalesce((
            select max(pg.total) from paged pg
        ), (
            select max(m.total) from matched m
        ), 0)
    )
$$;

comment on function public.get_published_article_cards_page_by_author(text, text, integer, integer) is
    'Paginated public article cards for an author (localized slug). Same '
    'matching, ordering and nested-label fallback as '
    'get_published_article_cards_by_author, but the window is applied to '
    'article rows before JSON is built. Returns { items, total }. Omits tags '
    'and video, which these listing cards do not render. SECURITY INVOKER: '
    'published/completed scoping comes from RLS.';

-- ============================================================================
-- RPC 3: paginated published article CARDS for a tag (localized slug).
--
-- Tag matching stays EXISTS-based, exactly as in 0068, so an article carrying
-- several tag rows that match the requested slug still yields ONE card. A JOIN
-- here would multiply both the items array and count(*) over().
-- ============================================================================
create or replace function public.get_published_article_cards_page_by_tag(
    p_slug text,
    p_lang text default 'arq',
    p_limit integer default 12,
    p_offset integer default 0
)
returns jsonb
language sql
stable
set search_path = ''
as $$
    with params as (
        select
            greatest(coalesce(p_limit, 12), 1) as lim,
            greatest(coalesce(p_offset, 0), 0) as off
    ),
    matched as (
        select
            a.id,
            a.published_at,
            a.featured,
            a.reading_time_minutes,
            au.id as author_id,
            au.avatar_url as author_avatar_url,
            ca.id as category_id,
            at_.slug,
            at_.title,
            at_.excerpt,
            count(*) over () as total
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
    ),
    paged as (
        select m.*
        from matched m
        order by m.published_at desc, m.id
        limit (select lim from params)
        offset (select off from params)
    ),
    docs as (
        select
            p.published_at as published_at,
            p.id as id,
            jsonb_build_object(
            'id', p.id,
            'slug', p.slug,
            'title', p.title,
            'excerpt', p.excerpt,
            'publishedAt', p.published_at,
            'featured', p.featured,
            'readingTimeMinutes', p.reading_time_minutes,
            'category', case when p.category_id is null then null else (
                select jsonb_build_object(
                    'id', p.category_id,
                    'slug', catr.slug,
                    'name', catr.name,
                    'description', catr.description
                )
                from public.category_translations catr
                where catr.category_id = p.category_id
                order by (catr.language_code = p_lang) desc, catr.language_code
                limit 1
            ) end,
            'author', case when p.author_id is not null then (
                select jsonb_build_object(
                    'id', p.author_id,
                    'slug', autr.slug,
                    'name', autr.display_name,
                    'avatarUrl', p.author_avatar_url
                )
                from public.author_translations autr
                where autr.author_id = p.author_id
                order by (autr.language_code = p_lang) desc, autr.language_code
                limit 1
            ) else null end,
            'cover', (
                select jsonb_build_object(
                    'storagePath', m.storage_path,
                    'bucket', m.bucket,
                    'alt', m.alt_text
                )
                from public.article_media am
                join public.media m on m.id = am.media_id
                where am.article_id = p.id and am.role = 'cover'
                order by am.sort_order, am.created_at
                limit 1
            )
        ) as doc
        from paged p
    )
    select jsonb_build_object(
        'items', coalesce((
            select jsonb_agg(d.doc order by d.published_at desc, d.id)
            from docs d
        ), '[]'::jsonb),
        'total', coalesce((
            select max(pg.total) from paged pg
        ), (
            select max(m.total) from matched m
        ), 0)
    )
$$;

comment on function public.get_published_article_cards_page_by_tag(text, text, integer, integer) is
    'Paginated public article cards for a tag (localized slug). Same EXISTS-based '
    'dedup, matching and ordering as get_published_article_cards_by_tag, but the '
    'window is applied to article rows before JSON is built. Returns '
    '{ items, total }. Omits tags and video, which these listing cards do not '
    'render. SECURITY INVOKER: published/completed scoping comes from RLS.';

-- ============================================================================
-- EXECUTE grants: anon, authenticated only, matching the 0068 convention.
-- ============================================================================
grant execute on function public.get_published_article_cards_page_by_category(text, text, integer, integer) to anon, authenticated;
grant execute on function public.get_published_article_cards_page_by_author(text, text, integer, integer) to anon, authenticated;
grant execute on function public.get_published_article_cards_page_by_tag(text, text, integer, integer) to anon, authenticated;
