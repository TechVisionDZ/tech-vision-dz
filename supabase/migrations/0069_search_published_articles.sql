-- ============================================================================
-- 0069_search_published_articles.sql
--
-- Server-side, paginated public article search.
--
-- WHY A FUNCTION AND NOT A POSTGREST QUERY
-- ----------------------------------------
-- The browser previously called `getPublishedArticles()`, which selected every
-- published article with its full relation graph (all translations incl. body,
-- tags, author, category, all media) and then filtered in JavaScript. That is a
-- full-corpus download on every submitted search term.
--
-- The client-side predicate was:
--
--     q = query.trim().toLowerCase()
--     title.toLowerCase().includes(q)
--       || excerpt.toLowerCase().includes(q)
--       || category.name.toLowerCase().includes(q)
--       || tags.some(label => label.toLowerCase().includes(q))
--
-- That cannot be expressed as a single PostgREST query without changing what it
-- matches, because:
--
--   1. The matched title/excerpt must come from the ONE translation the UI
--      actually displays (`find(lang) ?? first`), not from whichever locale an
--      embedded join happens to return. PostgREST has no per-parent
--      "preferred child row" concept.
--   2. The predicate spans three different relations (translations, category
--      translations, tag translations), each needing its own
--      prefer-requested-language-then-first localization.
--   3. Matching must not multiply parent rows: an article with 4 translations
--      and 6 tags must yield exactly one result card, not 24.
--   4. `.or(...)` across embedded resources cannot combine a parent column, an
--      embedded-translation column and a two-hop tag/category relation in one
--      filter without `!inner` hints that would drop articles lacking a match.
--
-- This function therefore owns filter + order + window, and returns only the
-- fields an article card renders.
--
-- SEMANTIC PARITY
-- ---------------
-- `strpos(lower(x), lower(needle)) > 0` is the direct equivalent of
-- `x.toLowerCase().includes(needle)`. `strpos` is deliberately used instead of
-- `LIKE`/`ILIKE` so that `%`, `_` and `\` in a user's query stay literal
-- characters, exactly as they are in JavaScript's `String.includes`. There is
-- no ranking, no fuzziness, no full-text search and no stemming.
--
-- Searchable fields are exactly the four the JavaScript filter used:
-- translation title, translation excerpt, category name, tag label. Body, slug,
-- author name and SEO fields are NOT searched and NOT returned, matching the
-- previous behavior.
--
-- The article body is deliberately not part of this predicate: the old filter
-- never searched it, and the returned card never rendered it.
--
-- SECURITY
-- --------
-- SECURITY INVOKER (the default; no SECURITY DEFINER), `set search_path = ''`,
-- every object schema-qualified. The function therefore runs with the CALLER's
-- privileges and is re-checked against RLS exactly like a PostgREST read:
--
--   * public.articles              -> articles_select_public: status='published'
--   * public.article_translations  -> article_translations_select_public:
--                                     status='completed' AND parent published
--   * public.article_tags          -> article_tags_select_public: parent published
--   * public.article_media / media -> public select policies, parent published
--
-- No policy is relaxed, no table grant changes, and the `anon` column
-- allow-list on public.articles (migration 0068) already covers every column
-- read here (id, status, featured, published_at, reading_time_minutes,
-- video_url, author_id, category_id). Unpublished content is unreachable for
-- anon regardless of the arguments passed.
--
-- EXECUTE is granted to anon, authenticated only.
--
-- PERFORMANCE
-- -----------
-- No index is added by this migration. The existing
-- articles(status, published_at desc), article_translations(article_id, status)
-- and translation unique(language_code, slug) indexes already serve the
-- published scan and the per-article translation lookup. Substring matching
-- (`strpos`) is not indexable by a btree; adding pg_trgm or a GIN index would
-- change nothing about the semantics and is left for a phase that can measure a
-- real query plan first.
-- ============================================================================

create or replace function public.search_published_articles(
    p_query text,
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
    -- btrim + lower mirror String.prototype.trim()/toLowerCase() on the query.
    needle as (
        select lower(btrim(coalesce(p_query, ''))) as q
    ),
    -- Published candidates only. A blank query matches nothing: the client
    -- renders its "enter a term" state without issuing a request, so this only
    -- guards the function against returning the whole corpus.
    candidates as (
        select
            a.id,
            a.featured,
            a.published_at,
            a.reading_time_minutes,
            a.video_url,
            a.author_id,
            a.category_id
        from public.articles a
        cross join needle n
        where a.status = 'published'
          and n.q <> ''
    ),
    -- One row per article: the translation the card will actually display
    -- (requested language, else the first completed one) and the category label
    -- in the same localization. The lateral guarantees at most one row each, so
    -- an article can never be duplicated by its own translations.
    enriched as (
        select
            c.id,
            c.featured,
            c.published_at,
            c.reading_time_minutes,
            c.video_url,
            c.author_id,
            c.category_id,
            tr.slug,
            tr.title,
            tr.excerpt,
            cat.slug as category_slug,
            cat.name as category_name
        from candidates c
        join lateral (
            select t.slug, t.title, t.excerpt
            from public.article_translations t
            where t.article_id = c.id
              and t.status = 'completed'
            order by (t.language_code = p_lang) desc, t.language_code
            limit 1
        ) tr on true
        left join lateral (
            select catr.slug, catr.name
            from public.category_translations catr
            where catr.category_id = c.category_id
            order by (catr.language_code = p_lang) desc, catr.language_code
            limit 1
        ) cat on true
    ),
    matched as (
        select e.id, e.published_at
        from enriched e
        cross join needle n
        where strpos(lower(e.title), n.q) > 0
           or strpos(lower(coalesce(e.excerpt, '')), n.q) > 0
           or strpos(lower(coalesce(e.category_name, '')), n.q) > 0
           -- Tag labels, localized the same way. EXISTS (not a join) so tags
           -- never multiply the result rows, mirroring the JavaScript
           -- `tags.some(...)` check.
           or exists (
                select 1
                from public.article_tags atg
                join public.tags tg on tg.id = atg.tag_id
                join lateral (
                    select ttr.label
                    from public.tag_translations ttr
                    where ttr.tag_id = tg.id
                    order by (ttr.language_code = p_lang) desc, ttr.language_code
                    limit 1
                ) tl on true
                where atg.article_id = e.id
                  and strpos(lower(tl.label), n.q) > 0
           )
    ),
    -- Server-side window. `published_at desc, id` is the ordering the previous
    -- query already used (.order('published_at', {ascending:false})); the id
    -- tiebreaker is what makes paging stable across pages.
    paged as (
        select m.id
        from matched m
        order by m.published_at desc, m.id
        limit (select lim from params)
        offset (select off from params)
    ),
    docs as (
        select
            e.published_at,
            e.id,
            jsonb_build_object(
                'id', e.id,
                'slug', e.slug,
                'title', e.title,
                'excerpt', e.excerpt,
                'publishedAt', e.published_at,
                'featured', e.featured,
                'readingTimeMinutes', e.reading_time_minutes,
                'category', case when e.category_slug is not null then
                    jsonb_build_object(
                        'id', e.category_id,
                        'slug', e.category_slug,
                        'name', e.category_name,
                        'description', null
                    )
                else null end,
                'author', case when e.author_id is not null then (
                    select jsonb_build_object(
                        'id', au.id,
                        'slug', autr.slug,
                        'name', autr.display_name,
                        'avatarUrl', au.avatar_url
                    )
                    from public.authors au
                    join public.author_translations autr
                      on autr.author_id = au.id
                    where au.id = e.author_id
                    order by (autr.language_code = p_lang) desc, autr.language_code
                    limit 1
                ) else null end,
                -- Only the cover: a card renders one image, and every other
                -- media role (gallery, inline, video, download, attachment) is
                -- skipped entirely instead of being fetched and discarded.
                'cover', (
                    select jsonb_build_object(
                        'storagePath', m.storage_path,
                        'bucket', m.bucket,
                        'alt', m.alt_text
                    )
                    from public.article_media am
                    join public.media m on m.id = am.media_id
                    where am.article_id = e.id and am.role = 'cover'
                    order by am.sort_order, am.created_at
                    limit 1
                ),
                -- Kept because ArticleCard draws a play badge for both embed
                -- and uploaded video; previously produced by toPublicVideo.
                'video', case
                    when e.video_url is not null and btrim(e.video_url) <> ''
                        then jsonb_build_object('kind', 'embed', 'url', btrim(e.video_url))
                    else (
                        select jsonb_build_object(
                            'kind', 'upload',
                            'storagePath', m.storage_path,
                            'bucket', m.bucket
                        )
                        from public.article_media am
                        join public.media m on m.id = am.media_id
                        where am.article_id = e.id and am.role = 'video'
                        order by am.sort_order, am.created_at
                        limit 1
                    )
                end
            ) as doc
            from enriched e
            join paged pg on pg.id = e.id
    )
    select jsonb_build_object(
        'total', (select count(*) from matched),
        'items', coalesce((
            select jsonb_agg(d.doc order by d.published_at desc, d.id)
            from docs d
        ), '[]'::jsonb)
    )
$$;

comment on function public.search_published_articles(text, text, integer, integer) is
    'Public paginated article search. Filters the four fields the previous '
    'client-side search matched (translation title, translation excerpt, '
    'category name, tag label) with strpos/lower substring semantics, orders by '
    'published_at desc, id, and returns { items, total } of lean article cards. '
    'SECURITY INVOKER: published + completed-only scoping comes from RLS.';

grant execute on function public.search_published_articles(text, text, integer, integer) to anon, authenticated;
