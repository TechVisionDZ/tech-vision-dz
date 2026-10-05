import { describe, expect, it } from 'vitest'
import migration0069 from '../../supabase/migrations/0069_search_published_articles.sql?raw'
import migration0068 from '../../supabase/migrations/0068_public_article_privacy.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for the public search RPC (migration 0069). Before
// it, /search downloaded every published article with its full relation graph
// and filtered the corpus in the browser. These assertions pin the properties
// that make the server-side replacement safe: identical substring matching over
// the same four fields, published/completed scoping, one row per article,
// published_at DESC ordering, a server-side window, an exact total, no payload
// beyond what an article card renders, and no privilege escalation.
//
// NOTE: This is structural coverage. It does not execute the function against a
// real Supabase project; `supabase db lint` / integration testing remains the
// live verification step.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

// The migration header is a long explanatory comment that necessarily names the
// things the function must NOT contain (security definer, LIKE, pg_trgm, ...).
// Negative assertions therefore run against the executable SQL only.
function stripComments(sql: string): string {
  return sql.replace(/--[^\n]*/g, '')
}

const SQL = stripComments(migration0069)

function functionBody(sql: string): string {
  return (
    sql.match(
      /create\s+or\s+replace\s+function\s+public\.search_published_articles\([\s\S]*?\$\$([\s\S]*?)\$\$;/i,
    )?.[1] ?? ''
  )
}

const BODY = functionBody(SQL)

describe('search_published_articles migration 0069 contract', () => {
  it('exists and is ordered after migration 0068', () => {
    expect(migration0069.length).toBeGreaterThan(0)
    expect(migration0068.length).toBeGreaterThan(0)
    expect(BODY.length).toBeGreaterThan(0)
  })

  it('is a jsonb, sql, stable function with the search_path pinned', () => {
    expect(re('p_query\\s+text').test(SQL)).toBe(true)
    expect(re("p_lang\\s+text\\s+default\\s+'arq'").test(SQL)).toBe(true)
    expect(re('p_limit\\s+integer\\s+default\\s+12').test(SQL)).toBe(true)
    expect(re('p_offset\\s+integer\\s+default\\s+0').test(SQL)).toBe(true)
    expect(re('returns\\s+jsonb').test(SQL)).toBe(true)
    expect(re('language\\s+sql').test(SQL)).toBe(true)
    expect(re('stable').test(SQL)).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(SQL)).toBe(true)
  })

  it('stays SECURITY INVOKER so RLS applies to the caller', () => {
    expect(re('security\\s+definer').test(SQL)).toBe(false)
  })

  it('contains no dynamic SQL', () => {
    expect(re('execute\\s+immediate').test(SQL)).toBe(false)
    expect(re('format\\(').test(SQL)).toBe(false)
    expect(re('quote_ident').test(SQL)).toBe(false)
  })

  it('grants EXECUTE to anon and authenticated only', () => {
    expect(
      re(
        'grant\\s+execute\\s+on\\s+function\\s+public\\.search_published_articles\\(text, text, integer, integer\\)\\s+to\\s+anon, authenticated',
      ).test(SQL),
    ).toBe(true)
    expect(re('grant[^;]*\\bto\\s+anon, authenticated, service_role').test(SQL)).toBe(
      false,
    )
  })

  it('scopes results to published articles and completed translations', () => {
    expect(re("where\\s+a\\.status\\s*=\\s*'published'").test(BODY)).toBe(true)
    expect(re("t\\.status\\s*=\\s*'completed'").test(BODY)).toBe(true)
    // No path may widen the scope back to every article.
    expect(re("status\\s*(<>|!=)\\s*'published'").test(BODY)).toBe(false)
  })

  it('matches exactly the four fields the removed client-side filter used', () => {
    expect(re('strpos\\(lower\\(e\\.title\\),\\s*n\\.q\\)\\s*>\\s*0').test(BODY)).toBe(true)
    expect(
      re("strpos\\(lower\\(coalesce\\(e\\.excerpt, ''\\)\\),\\s*n\\.q\\)\\s*>\\s*0").test(
        BODY,
      ),
    ).toBe(true)
    expect(
      re("strpos\\(lower\\(coalesce\\(e\\.category_name, ''\\)\\),\\s*n\\.q\\)\\s*>\\s*0").test(
        BODY,
      ),
    ).toBe(true)
    expect(re('strpos\\(lower\\(tl\\.label\\),\\s*n\\.q\\)\\s*>\\s*0').test(BODY)).toBe(true)
    // Body, slug, author name and SEO text were never searched before.
    for (const column of ['e.body', 'e.slug', 'e.excerpt_html', 'e.seo_title']) {
      expect(re(`strpos\\([^)]*${column.replace('.', '\\.')}`).test(BODY)).toBe(false)
    }
  })

  it('preserves case-insensitive substring semantics without LIKE wildcards', () => {
    // lower(query) with btrim mirrors trim().toLowerCase() in JavaScript, and
    // strpos is what String.includes did; LIKE would treat % and _ as wildcards.
    expect(re('lower\\(btrim\\(coalesce\\(p_query, \'\'\\)\\)\\)').test(BODY)).toBe(true)
    expect(re('\\b(ilike|like)\\b').test(BODY)).toBe(false)
    expect(re("'%'\\s*\\|\\|").test(BODY)).toBe(false)
  })

  it('resolves one displayed translation per article and never duplicates rows', () => {
    // A lateral with LIMIT 1 is what replaces the old "first embedded row"
    // fallback; the explicit ordering makes it deterministic.
    expect(re('join\\s+lateral').test(BODY)).toBe(true)
    expect(re('order\\s+by\\s+\\(t\\.language_code\\s*=\\s*p_lang\\)\\s+desc,\\s*t\\.language_code').test(BODY)).toBe(true)
    // Tags are matched through EXISTS so a multi-tag article stays one row.
    expect(re('\\bexists\\s*\\(\\s*select\\s+1').test(BODY)).toBe(true)
  })

  it('localizes the category name and tag labels in the requested language', () => {
    expect(re('public\\.category_translations').test(BODY)).toBe(true)
    expect(
      re('order\\s+by\\s+\\(catr\\.language_code\\s*=\\s*p_lang\\)\\s+desc,\\s*catr\\.language_code').test(
        BODY,
      ),
    ).toBe(true)
    expect(re('public\\.tag_translations').test(BODY)).toBe(true)
    expect(
      re('order\\s+by\\s+\\(ttr\\.language_code\\s*=\\s*p_lang\\)\\s+desc,\\s*ttr\\.language_code').test(
        BODY,
      ),
    ).toBe(true)
    expect(re('order\\s+by\\s+\\(autr\\.language_code\\s*=\\s*p_lang\\)\\s+desc,\\s*autr\\.language_code').test(BODY)).toBe(
      true,
    )
  })

  it('paginates in the database with a stable published_at DESC, id order', () => {
    expect(re('limit\\s+\\(select\\s+lim\\s+from\\s+params\\)').test(BODY)).toBe(true)
    expect(re('offset\\s+\\(select\\s+off\\s+from\\s+params\\)').test(BODY)).toBe(true)
    expect(re('order\\s+by\\s+m\\.published_at\\s+desc,\\s*m\\.id').test(BODY)).toBe(true)
    expect(re('jsonb_agg\\(d\\.doc\\s+order\\s+by\\s+d\\.published_at\\s+desc,\\s*d\\.id\\)').test(BODY)).toBe(
      true,
    )
    // Clamped so a hostile or malformed argument cannot ask for the whole table
    // or a negative offset.
    expect(re('greatest\\(coalesce\\(p_limit,\\s*12\\),\\s*1\\)').test(BODY)).toBe(true)
    expect(re('greatest\\(coalesce\\(p_offset,\\s*0\\),\\s*0\\)').test(BODY)).toBe(true)
  })

  it('returns the exact match count with the page, not just the page length', () => {
    expect(re("'total',\\s*\\(select\\s+count\\(\\*\\)\\s+from\\s+matched\\)").test(BODY)).toBe(
      true,
    )
    expect(re("'items',\\s*coalesce").test(BODY)).toBe(true)
    expect(re("'\\[\\]'::jsonb").test(BODY)).toBe(true)
  })

  it('returns only the article-card fields, including cover and video', () => {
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
      "'video'",
    ]) {
      expect(BODY.includes(key), `search card should emit JSON key ${key}`).toBe(true)
    }
    for (const key of [
      "'body'",
      "'seo_title'",
      "'meta_description'",
      "'keywords'",
      "'viewsCount'",
      "'software'",
      "'download'",
      "'gallery'",
      "'tags'",
    ]) {
      expect(
        BODY.includes(key),
        `search card should not emit JSON key ${key}`,
      ).toBe(false)
    }
  })

  it('reads only the cover role and the video role, never gallery or inline media', () => {
    expect(re("am\\.role\\s*=\\s*'cover'").test(BODY)).toBe(true)
    expect(re("am\\.role\\s*=\\s*'video'").test(BODY)).toBe(true)
    for (const role of ['gallery', 'inline', 'download', 'attachment']) {
      expect(BODY.includes(`'${role}'`)).toBe(false)
    }
    // No caption or media metadata leaks into the card.
    expect(re('am\\.caption').test(BODY)).toBe(false)
  })

  it('schema-qualifies every table it reads', () => {
    const unqualified = [
      'articles',
      'article_translations',
      'article_media',
      'article_tags',
      'media',
      'tags',
      'tag_translations',
      'categories',
      'category_translations',
      'authors',
      'author_translations',
    ]
    for (const table of unqualified) {
      // Every mention must be preceded by `public.`
      const mentions = [...BODY.matchAll(new RegExp(`(?<![.\\w])${table}\\b`, 'g'))]
      for (const mention of mentions) {
        const before = BODY.slice(Math.max(0, mention.index - 7), mention.index)
        expect(before, `${table} should be schema-qualified`).toMatch(/public\.$/)
      }
    }
  })

  it('adds no index, table, policy or other DDL', () => {
    expect(re('create\\s+table').test(SQL)).toBe(false)
    expect(re('create\\s+index').test(SQL)).toBe(false)
    expect(re('create\\s+policy').test(SQL)).toBe(false)
    expect(re('\\balter\\s+table').test(SQL)).toBe(false)
    expect(re('\\bdrop\\b').test(SQL)).toBe(false)
    expect(re('\\bgrant\\s+select').test(SQL)).toBe(false)
  })

  it('introduces no trigram, full-text or ranking machinery', () => {
    expect(re('pg_trgm').test(SQL)).toBe(false)
    expect(re('tsvector|to_tsquery|plainto_tsquery|websearch_to_tsquery').test(SQL)).toBe(
      false,
    )
    expect(re('similarity\\s*\\(').test(SQL)).toBe(false)
    expect(re('word_similarity|ts_rank').test(SQL)).toBe(false)
  })
})
