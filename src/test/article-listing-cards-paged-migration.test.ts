import { describe, expect, it } from 'vitest'
import migration0070 from '../../supabase/migrations/0070_article_listing_cards_paged.sql?raw'
import migration0069 from '../../supabase/migrations/0069_search_published_articles.sql?raw'
import migration0068 from '../../supabase/migrations/0068_public_article_privacy.sql?raw'
import migration0052 from '../../supabase/migrations/0052_article_listing_cards.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for the paginated public listing-card RPCs
// (migration 0070). Phase 4 moved the 12-row window from the browser into
// Postgres: the 0052/0068 functions aggregated every matching card into one
// JSONB array and the page sliced it. These assertions pin the properties that
// make the replacement correct and no wider than its predecessors.
//
// The critical guarantees are (a) identical matching/localization/ordering
// semantics, (b) LIMIT/OFFSET applied to article ROWS before any JSON is built,
// (c) total from count(*) over() on the unwindowed set, (d) one row per article,
// (e) no tags/video in the payload, (f) no privilege change, and (g) the three
// predecessor functions left intact for existing consumers.
//
// NOTE: This is structural coverage. It does not execute the functions against a
// real Supabase project; `supabase db lint` plus staging EXPLAIN ANALYZE is the
// live verification step.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

// The 0070 header comment necessarily names the constructs the body must not
// contain (SECURITY DEFINER, pg_trgm, ...), so negative assertions run against
// comment-stripped SQL.
function stripComments(sql: string): string {
  return sql.replace(/--[^\n]*/g, '')
}

const SQL = stripComments(migration0070)

const CATEGORY_FN = 'get_published_article_cards_page_by_category'
const AUTHOR_FN = 'get_published_article_cards_page_by_author'
const TAG_FN = 'get_published_article_cards_page_by_tag'
const NEW_FNS = [CATEGORY_FN, AUTHOR_FN, TAG_FN]

function functionBlock(functionName: string): string {
  return (
    SQL.match(
      new RegExp(
        `create\\s+or\\s+replace\\s+function\\s+public\\.${functionName}\\([\\s\\S]*?\\$\\$;`,
        'i',
      ),
    )?.[0] ?? ''
  )
}

function functionBody(functionName: string): string {
  return (
    SQL.match(
      new RegExp(
        `create\\s+or\\s+replace\\s+function\\s+public\\.${functionName}\\([\\s\\S]*?\\$\\$([\\s\\S]*?)\\$\\$;`,
        'i',
      ),
    )?.[1] ?? ''
  )
}

describe('article_listing_cards_paged migration 0070 contract', () => {
  it('exists and is ordered after 0069, 0068 and 0052', () => {
    expect(migration0070.length).toBeGreaterThan(0)
    expect(migration0069.length).toBeGreaterThan(0)
    expect(migration0068.length).toBeGreaterThan(0)
    expect(migration0052.length).toBeGreaterThan(0)
    // 0070 sorts last numerically.
    expect(Number.parseInt('0070', 10)).toBeGreaterThan(
      Number.parseInt('0069', 10),
    )
  })

  it('defines exactly the three expected paginated RPCs', () => {
    const defined = [
      ...SQL.matchAll(
        /create\s+or\s+replace\s+function\s+public\.(\w+)\s*\(/gi,
      ),
    ].map((m) => m[1])
    expect(defined.sort()).toEqual([...NEW_FNS].sort())
  })

  it('declares the exact (text, text, integer, integer) signature on all three', () => {
    for (const name of NEW_FNS) {
      const fn = functionBlock(name)
      expect(fn, `${name} should be defined`).not.toBe('')
      expect(re('p_slug\\s+text').test(fn)).toBe(true)
      expect(re("p_lang\\s+text\\s+default\\s+'arq'").test(fn)).toBe(true)
      expect(re('p_limit\\s+integer\\s+default\\s+12').test(fn)).toBe(true)
      expect(re('p_offset\\s+integer\\s+default\\s+0').test(fn)).toBe(true)
      expect(re('returns\\s+jsonb').test(fn)).toBe(true)
      expect(re('language\\s+sql').test(fn)).toBe(true)
    }
  })

  it('is STABLE with search_path pinned on all three', () => {
    for (const name of NEW_FNS) {
      const fn = functionBlock(name)
      expect(re('stable').test(fn)).toBe(true)
      expect(re("set\\s+search_path\\s*=\\s*''").test(fn)).toBe(true)
    }
  })

  it('stays SECURITY INVOKER so RLS applies to the caller', () => {
    expect(re('security\\s+definer').test(SQL)).toBe(false)
    for (const name of NEW_FNS) {
      expect(re('security\\s+definer').test(functionBlock(name))).toBe(false)
    }
  })

  it('contains no dynamic SQL', () => {
    expect(re('execute\\s+immediate').test(SQL)).toBe(false)
    expect(re('format\\(').test(SQL)).toBe(false)
    expect(re('quote_ident').test(SQL)).toBe(false)
  })

  it('grants EXECUTE to anon and authenticated, and nothing else', () => {
    for (const name of NEW_FNS) {
      expect(
        re(
          `grant\\s+execute\\s+on\\s+function\\s+public\\.${name}\\(text, text, integer, integer\\)\\s+to\\s+anon, authenticated`,
        ).test(SQL),
        `${name} should be executable by anon and authenticated`,
      ).toBe(true)
    }
    expect(re('grant[^;]*\\bservice_role').test(SQL)).toBe(false)
    expect(re('grant\\s+select').test(SQL)).toBe(false)
    expect(re('grant\\s+all').test(SQL)).toBe(false)
  })

  it('clamps limit and offset so a zero/negative argument cannot unbind the response', () => {
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      expect(re('greatest\\(coalesce\\(p_limit,\\s*12\\),\\s*1\\)').test(body)).toBe(
        true,
      )
      expect(
        re('greatest\\(coalesce\\(p_offset,\\s*0\\),\\s*0\\)').test(body),
      ).toBe(true)
      // The clamped values, not the raw parameters, drive the window.
      expect(re('limit\\s+\\(select\\s+lim\\s+from\\s+params\\)').test(body)).toBe(
        true,
      )
      expect(
        re('offset\\s+\\(select\\s+off\\s+from\\s+params\\)').test(body),
      ).toBe(true)
    }
  })

  it('scopes every RPC to published articles', () => {
    for (const name of NEW_FNS) {
      expect(re("where\\s+a\\.status\\s*=\\s*'published'").test(functionBody(name))).toBe(
        true,
      )
    }
    // No path may widen the scope back to every article.
    expect(re("status\\s*(<>|!=)\\s*'published'").test(SQL)).toBe(false)
  })

  it('requires an article translation in exactly the requested language', () => {
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      expect(
        re(
          'join\\s+public\\.article_translations\\s+at_\\s+on\\s+at_\\.article_id\\s*=\\s*a\\.id\\s+and\\s+at_\\.language_code\\s*=\\s*p_lang',
        ).test(body),
      ).toBe(true)
    }
    // No fallback language was added for the article's own translation.
    expect(
      re('at_\\.language_code\\s*<>\\s*p_lang').test(SQL),
    ).toBe(false)
    expect(
      re('coalesce\\(\\s*at_\\.language_code').test(SQL),
      'article translation must not fall back to another language',
    ).toBe(false)
  })

  it('matches the CATEGORY through the localized translation slug', () => {
    const body = functionBody(CATEGORY_FN)
    expect(
      re(
        'join\\s+public\\.category_translations\\s+catr\\s+on\\s+catr\\.category_id\\s*=\\s*ca\\.id\\s+and\\s+catr\\.language_code\\s*=\\s*p_lang\\s+and\\s+catr\\.slug\\s*=\\s*p_slug',
      ).test(body),
    ).toBe(true)
    expect(re('join\\s+public\\.categories\\s+ca\\s+on\\s+ca\\.id\\s*=\\s*a\\.category_id').test(body)).toBe(
      true,
    )
    // The canonical slug column is never the match target.
    expect(re('ca\\.slug\\s*=\\s*p_slug').test(body)).toBe(false)
  })

  it('matches the AUTHOR through the localized translation slug', () => {
    const body = functionBody(AUTHOR_FN)
    expect(
      re(
        'join\\s+public\\.author_translations\\s+autr\\s+on\\s+autr\\.author_id\\s*=\\s*au\\.id\\s+and\\s+autr\\.language_code\\s*=\\s*p_lang\\s+and\\s+autr\\.slug\\s*=\\s*p_slug',
      ).test(body),
    ).toBe(true)
    expect(re('join\\s+public\\.authors\\s+au\\s+on\\s+au\\.id\\s*=\\s*a\\.author_id').test(body)).toBe(
      true,
    )
    expect(re('au\\.slug\\s*=\\s*p_slug').test(body)).toBe(false)
  })

  it('matches the TAG through the localized translation slug using EXISTS (one row per article)', () => {
    const body = functionBody(TAG_FN)
    expect(
      re('and\\s+exists\\s*\\(\\s*select\\s+1\\s+from\\s+public\\.article_tags\\s+atg').test(
        body,
      ),
    ).toBe(true)
    expect(
      re('join\\s+public\\.tags\\s+t\\s+on\\s+t\\.id\\s*=\\s*atg\\.tag_id').test(body),
    ).toBe(true)
    expect(
      re(
        'join\\s+public\\.tag_translations\\s+ttr\\s+on\\s+ttr\\.tag_id\\s*=\\s*t\\.id\\s+and\\s+ttr\\.language_code\\s*=\\s*p_lang\\s+and\\s+ttr\\.slug\\s*=\\s*p_slug',
      ).test(body),
    ).toBe(true)
    expect(re('where\\s+atg\\.article_id\\s*=\\s*a\\.id').test(body)).toBe(true)
    // A JOIN on article_tags would duplicate cards and inflate count(*) over().
    expect(
      re('join\\s+public\\.article_tags').test(body),
      'tag matching must stay EXISTS-based to avoid duplicate rows',
    ).toBe(false)
  })

  it('keeps the nested label fallback for non-matching author/category entities', () => {
    expect(
      re('order\\s+by\\s+\\(autr\\.language_code\\s*=\\s*p_lang\\)\\s+desc,\\s*autr\\.language_code').test(
        SQL,
      ),
    ).toBe(true)
    expect(
      re('order\\s+by\\s+\\(catr\\.language_code\\s*=\\s*p_lang\\)\\s+desc,\\s*catr\\.language_code').test(
        SQL,
      ),
    ).toBe(true)
  })

  it('orders by published_at DESC with the a.id tie-breaker', () => {
    for (const name of NEW_FNS) {
      expect(
        re('order\\s+by\\s+m\\.published_at\\s+desc,\\s*m\\.id').test(functionBody(name)),
      ).toBe(true)
    }
  })

  it('makes the JSON array ordering explicit rather than relying on CTE row order', () => {
    // A CTE's ORDER BY does not bind the rows a later aggregate consumes: the
    // planner may re-order them. Each aggregate therefore repeats the sort on
    // the columns `docs` carries forward.
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      expect(
        re(
          'select\\s+jsonb_agg\\(d\\.doc\\s+order\\s+by\\s+d\\.published_at\\s+desc,\\s*d\\.id\\)\\s+from\\s+docs\\s+d',
        ).test(body),
        `${name} must aggregate with an explicit order by`,
      ).toBe(true)
      // docs must forward the sort keys for that aggregate to reference.
      const docs = body.match(/docs\s+as\s*\(([\s\S]*?)\n\s*\)\s*\n/i)?.[1] ?? ''
      expect(re('p\\.published_at').test(docs), `${name} docs carries published_at`).toBe(
        true,
      )
      expect(re('p\\.id').test(docs), `${name} docs carries id`).toBe(true)
    }
  })

  it('projects every paged column that the docs CTE reads', () => {
    // `paged` is `select m.*` from `matched`, so `docs` may only reference
    // columns `matched` actually projects. A lateral/late join whose columns are
    // never projected yields a runtime "column does not exist" error.
    const passthrough = [
      'id',
      'published_at',
      'featured',
      'reading_time_minutes',
      'slug',
      'title',
      'excerpt',
    ]
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      const matched =
        body.match(/matched\s+as\s*\(([\s\S]*?)\n\s*\),\s*\n\s*paged as/i)?.[1] ?? ''
      expect(matched.length, `${name} matched block found`).toBeGreaterThan(0)

      const projected = new Set<string>([
        ...passthrough,
        ...[...matched.matchAll(/\bas\s+(\w+)/gi)].map((m) => m[1].toLowerCase()),
      ])
      // Only the docs block references `p.`; the trailing jsonb_build_object
      // wrapper references `pg.`/`m.` for the total, so bound the scan to docs.
      const docs = body.match(/docs\s+as\s*\(([\s\S]*?)\n\s*\)\s*\n/i)?.[1] ?? ''
      expect(docs.length, `${name} docs block found`).toBeGreaterThan(0)

      const referenced = new Set(
        [...docs.matchAll(/\bp\.(\w+)/g)].map((m) => m[1].toLowerCase()),
      )
      expect(referenced.size, `${name} docs reads paged columns`).toBeGreaterThan(0)
      for (const column of referenced) {
        expect(
          projected.has(column),
          `${name}.docs reads p.${column} but matched never projects it`,
        ).toBe(true)
      }
    }
  })

  it('never references a matched-stage table alias from the docs CTE', () => {
    // The docs CTE can only see `paged`'s columns. `catr`/`autr`/`am`/`m` appear
    // legitimately inside nested scalar subqueries; the base aliases from the
    // matched stage (a, au, ca, at_, autr) do not exist in scope there.
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      const docs = body.match(/docs\s+as\s*\(([\s\S]*?)\n\s*\)\s*\n/i)?.[1] ?? ''
      expect(docs.length, `${name} docs block found`).toBeGreaterThan(0)
      for (const alias of ['a', 'au', 'ca', 'at_']) {
        expect(
          re(`\\b${alias}\\.\\w`).test(docs),
          `${name}.docs must not reference the out-of-scope alias ${alias}`,
        ).toBe(false)
      }
    }
  })

  it('derives total from count(*) over() on the unwindowed matched set', () => {
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      expect(re('count\\(\\*\\)\\s+over\\s*\\(\\)').test(body)).toBe(true)
      // The count lives on the unwindowed CTE, not on the page.
      expect(re('matched\\s+as\\s*\\(').test(body)).toBe(true)
      expect(
        re('select\\s+jsonb_build_object\\(\\s*\\x27items\\x27').test(body),
      ).toBe(true)
      expect(re('\\x27total\\x27,').test(body)).toBe(true)
      // An out-of-range page still reports the full match count rather than 0.
      expect(re('select\\s+max\\(m\\.total\\)\\s+from\\s+matched\\s+m').test(body)).toBe(
        true,
      )
    }
  })

  it('applies LIMIT/OFFSET to article rows BEFORE building any JSON', () => {
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      const pagedIdx = body.search(/,\s*paged\s+as\s*\(/i)
      const docsIdx = body.search(/,\s*docs\s+as\s*\(/i)
      const aggIdx = body.search(/jsonb_agg\(/i)
      expect(pagedIdx, `${name} should have a paged CTE`).toBeGreaterThan(-1)
      expect(docsIdx, `${name} should have a docs CTE`).toBeGreaterThan(-1)
      // The window CTE must be defined before the JSON builder, and jsonb_agg
      // must live in the final projection, reading only `docs`.
      expect(pagedIdx).toBeLessThan(docsIdx)
      expect(aggIdx).toBeGreaterThan(docsIdx)
      // The final aggregation reads only the windowed `docs` CTE.
      expect(re('from\\s+docs\\s+d').test(body)).toBe(true)
      expect(
        re('jsonb_agg\\([^)]*matched').test(body),
        'jsonb_agg must not read the unwindowed matched set',
      ).toBe(false)
      // `docs` must be sourced from `paged`, never straight from `matched`.
      expect(re('docs\\s+as\\s*\\(\\s*select[\\s\\S]*?from\\s+paged\\s+p').test(body)).toBe(
        true,
      )
      expect(
        re('from\\s+matched\\s+m\\s+limit').test(body),
        'only the paged CTE may apply the window',
      ).toBe(false)
    }
  })

  it('returns an empty array and a real total when the page is empty', () => {
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      expect(re("'\\[\\]'::jsonb").test(body)).toBe(true)
      expect(re('coalesce\\(').test(body)).toBe(true)
    }
  })

  it('emits every card field these pages render, with unchanged key names', () => {
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      for (const key of [
        "'id'",
        "'slug'",
        "'title'",
        "'excerpt'",
        "'publishedAt'",
        "'featured'",
        "'readingTimeMinutes'",
        "'category'",
        "'author'",
        "'cover'",
      ]) {
        expect(body.includes(key), `${name} should emit JSON key ${key}`).toBe(true)
      }
      // Cover shape preserved verbatim.
      for (const key of ["'storagePath'", "'bucket'", "'alt'"]) {
        expect(body.includes(key), `${name} cover key ${key}`).toBe(true)
      }
      // Nested metadata: the JSON keys and the columns feeding them.
      for (const key of ["'description'", "'name'", "'slug'", "'avatarUrl'"]) {
        expect(body.includes(key), `${name} metadata key ${key}`).toBe(true)
      }
      for (const column of ['avatar_url', 'name']) {
        expect(
          new RegExp(`\\b${column}\\b`).test(body),
          `${name} should read the ${column} column`,
        ).toBe(true)
      }
    }
  })

  it('does NOT emit tags or video in the new RPC payloads', () => {
    for (const name of NEW_FNS) {
      const body = functionBody(name)
      expect(body.includes("'tags'"), `${name} must not emit tags`).toBe(false)
      expect(body.includes("'video'"), `${name} must not emit video`).toBe(false)
    }
    // The per-card jsonb_agg over article_tags -> tags -> tag_translations is
    // gone from every RPC. article_tags survives only as the tag RPC's EXISTS
    // filter, never as a per-card aggregation.
    expect(SQL).not.toMatch(/jsonb_agg\([\s\S]{0,400}?article_tags/i)
    expect(functionBody(CATEGORY_FN)).not.toContain('article_tags')
    expect(functionBody(AUTHOR_FN)).not.toContain('article_tags')
    // The tag RPC references article_tags exactly once, inside EXISTS.
    const tagBody = functionBody(TAG_FN)
    expect([...tagBody.matchAll(/article_tags/gi)]).toHaveLength(1)
    expect(re('exists\\s*\\(\\s*select\\s+1\\s+from\\s+public\\.article_tags').test(tagBody)).toBe(
      true,
    )
  })

  it('does NOT fetch body, SEO, gallery, software, download or view count', () => {
    for (const key of [
      "'body'",
      "'seo_title'",
      "'meta_description'",
      "'keywords'",
      "'viewsCount'",
      "'views_count'",
      "'software'",
      "'download'",
      "'gallery'",
      "'affiliate'",
      "'downloadLink'",
    ]) {
      expect(SQL.includes(key), `paged RPCs should not emit ${key}`).toBe(false)
    }
    // No inline/gallery/download media role is selected; cover only.
    expect(re("am\\.role\\s*=\\s*'cover'").test(SQL)).toBe(true)
    for (const role of ['gallery', 'inline', 'download', 'attachment']) {
      expect(SQL.includes(`'${role}'`)).toBe(false)
    }
    expect(re('am\\.caption').test(SQL)).toBe(false)
  })

  it('keeps cover selection identical to the predecessor RPCs', () => {
    for (const name of NEW_FNS) {
      expect(
        re(
          "where\\s+am\\.article_id\\s*=\\s*p\\.id\\s+and\\s+am\\.role\\s*=\\s*'cover'\\s+order\\s+by\\s+am\\.sort_order,\\s+am\\.created_at\\s+limit\\s+1",
        ).test(functionBody(name)),
      ).toBe(true)
    }
  })

  it('schema-qualifies every table it reads', () => {
    const tables = [
      'articles',
      'article_translations',
      'article_tags',
      'article_media',
      'categories',
      'category_translations',
      'authors',
      'author_translations',
      'tags',
      'tag_translations',
      'media',
    ]
    // Scanned inside the function bodies only: the trailing
    // `comment on function ...` string literals are prose, not table reads.
    const bodies = NEW_FNS.map(functionBody).join('\n')
    for (const table of tables) {
      const mentions = [
        ...bodies.matchAll(new RegExp(`(?<![.\\w])${table}\\b`, 'g')),
      ]
      for (const mention of mentions) {
        const before = bodies.slice(Math.max(0, mention.index - 7), mention.index)
        expect(before, `${table} should be schema-qualified`).toMatch(/public\.$/)
      }
    }
  })

  it('adds no table DDL, index, policy, or other object', () => {
    expect(re('create\\s+table').test(SQL)).toBe(false)
    expect(re('create\\s+index').test(SQL)).toBe(false)
    expect(re('create\\s+policy').test(SQL)).toBe(false)
    expect(re('\\balter\\s+table').test(SQL)).toBe(false)
    expect(re('\\bdrop\\b').test(SQL)).toBe(false)
    expect(re('\\btruncate\\b').test(SQL)).toBe(false)
    expect(re('\\brevoke\\b').test(SQL)).toBe(false)
  })

  it('introduces no trigram, full-text or ranking machinery', () => {
    expect(re('pg_trgm').test(SQL)).toBe(false)
    expect(
      re('tsvector|to_tsquery|plainto_tsquery|websearch_to_tsquery').test(SQL),
    ).toBe(false)
    expect(re('similarity\\s*\\(').test(SQL)).toBe(false)
    expect(re('word_similarity|ts_rank').test(SQL)).toBe(false)
  })

  it('leaves the three predecessor RPCs intact for existing consumers', () => {
    for (const name of [
      'get_published_article_cards_by_category',
      'get_published_article_cards_by_author',
      'get_published_article_cards_by_tag',
    ]) {
      // 0070 must not redefine them.
      expect(
        re(`create\\s+or\\s+replace\\s+function\\s+public\\.${name}\\s*\\(`).test(SQL),
        `0070 must not redefine ${name}`,
      ).toBe(false)
      // They still exist, with their original (slug, lang) signature.
      expect(
        re(`create\\s+or\\s+replace\\s+function\\s+public\\.${name}\\(\\s*p_slug\\s+text`).test(
          stripComments(migration0052) + stripComments(migration0068),
        ),
        `${name} should still be defined`,
      ).toBe(true)
    }
    // 0070 does not touch the article-detail RPC either.
    expect(re('get_published_article_by_slug').test(SQL)).toBe(false)
  })
})
