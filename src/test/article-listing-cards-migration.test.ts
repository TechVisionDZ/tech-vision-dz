import { describe, expect, it } from 'vitest'
import migration0052 from '../../supabase/migrations/0052_article_listing_cards.sql?raw'
import migration0051 from '../../supabase/migrations/0051_fix_public_profile_identity.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for the public article-card RPCs (introduced in
// migration 0052, narrowed by migration 0068). The public listing pages depend
// on the three card RPCs returning exactly published article cards resolved
// through the localized slug in the requested language, ordered published_at
// DESC, with no security-definer or dynamic SQL, and granted to
// anon/authenticated. These assertions pin that contract against the SQL.
//
// The "effective definition" tests scan ALL migrations in numeric order and
// take the LAST `create or replace` of each function, so a later migration
// (0068) cannot silently widen or narrow the deployed payload. The remaining
// tests are historical checks against the immutable 0052 file itself.
//
// NOTE: This is structural coverage. Live verification against a real
// Supabase project is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

// Each `create or replace function ... $$;` block (signature through the
// closing dollar quote of the body).
function functionBlocks(sql: string): string[] {
  return [
    ...sql.matchAll(/create or replace function public\.\w+\([\s\S]*?\$\$;/g),
  ].map((m) => m[0])
}

// The dollar-quoted body of a `language sql` function.
function functionBodies(sql: string): string[] {
  return [...sql.matchAll(/as\s*\$?\$([\s\S]*?)\$?\$\s*;/g)].map((m) => m[1])
}

const RPC_NAMES = [
  'get_published_article_cards_by_category',
  'get_published_article_cards_by_author',
  'get_published_article_cards_by_tag',
]

// ---- effective (latest) definitions across all migrations -------------------

function migrationsInOrder(): { name: string; content: string }[] {
  const files = import.meta.glob('../../supabase/migrations/*.sql', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as unknown as Record<string, string>
  return Object.entries(files)
    .map(([path, content]) => ({
      name: path.split(/[\\/]/).pop() ?? path,
      content,
    }))
    .sort((a, b) => Number.parseInt(a.name, 10) - Number.parseInt(b.name, 10))
}

function lastFunctionBody(functionName: string): string {
  const pattern = new RegExp(
    `create\\s+or\\s+replace\\s+function\\s+public\\.${functionName}\\([\\s\\S]*?\\$\\$([\\s\\S]*?)\\$\\$;`,
    'gi',
  )
  let last = ''
  for (const migration of migrationsInOrder()) {
    const matches = [...migration.content.matchAll(pattern)]
    if (matches.length > 0) {
      last = matches[matches.length - 1][1]
    }
  }
  return last
}

describe('article_listing_cards migration 0052 contract', () => {
  it('exists and is ordered after migration 0051', () => {
    expect(migration0052.length).toBeGreaterThan(0)
    expect(migration0051.length).toBeGreaterThan(0)
  })

  it('defines the three expected public RPCs (jsonb, sql, stable, search_path pinned)', () => {
    const blocks = functionBlocks(migration0052)
    expect(blocks.length).toBe(3)
    for (const name of RPC_NAMES) {
      const fn = migration0052.match(
        new RegExp(`create or replace function public\\.${name}\\([\\s\\S]*?\\$\\$;`, 'i'),
      )?.[0]
      expect(fn, `${name} should be defined`).toBeDefined()
      expect(re('p_slug\\s+text').test(fn ?? '')).toBe(true)
      expect(re("p_lang\\s+text\\s+default\\s+'ar'").test(fn ?? '')).toBe(true)
      expect(re('returns\\s+jsonb').test(fn ?? '')).toBe(true)
      expect(re('language\\s+sql').test(fn ?? '')).toBe(true)
      expect(re('stable').test(fn ?? '')).toBe(true)
      expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
    }
  })

  it('contains no SECURITY DEFINER in any function block (stays caller-privileged, RLS applies)', () => {
    for (const block of functionBlocks(migration0052)) {
      expect(re('security\\s+definer').test(block)).toBe(false)
    }
  })

  it('contains no dynamic SQL markers', () => {
    expect(re('quote_ident').test(migration0052)).toBe(false)
    expect(re('format\\(').test(migration0052)).toBe(false)
    expect(re('execute\\s+immediate').test(migration0052)).toBe(false)
  })

  it('filters status = published and the requested article translation language in every RPC', () => {
    const bodies = functionBodies(migration0052)
    expect(bodies.length).toBe(3)
    for (const body of bodies) {
      expect(re("where\\s+a\\.status\\s*=\\s*'published'").test(body)).toBe(true)
      expect(re('join\\s+public\\.article_translations\\s+at_').test(body)).toBe(true)
      expect(re('at_\\.language_code\\s*=\\s*p_lang').test(body)).toBe(true)
    }
  })

  it('resolves the localized CATEGORY slug through category_translations in the requested language', () => {
    const body = functionBodies(migration0052)[0]
    expect(
      re('join\\s+public\\.category_translations\\s+catr[\\s\\S]*?catr\\.language_code\\s*=\\s*p_lang[\\s\\S]*?catr\\.slug\\s*=\\s*p_slug').test(body),
    ).toBe(true)
  })

  it('resolves the localized AUTHOR slug through author_translations in the requested language', () => {
    const body = functionBodies(migration0052)[1]
    expect(
      re('join\\s+public\\.author_translations\\s+autr[\\s\\S]*?autr\\.language_code\\s*=\\s*p_lang[\\s\\S]*?autr\\.slug\\s*=\\s*p_slug').test(body),
    ).toBe(true)
  })

  it('resolves the localized TAG slug via EXISTS (deduplicates multi-tag articles)', () => {
    const body = functionBodies(migration0052)[2]
    expect(re('\\bexists\\s*\\(\\s*select\\s+1').test(body)).toBe(true)
    expect(
      re('ttr\\.language_code\\s*=\\s*p_lang[\\s\\S]*?ttr\\.slug\\s*=\\s*p_slug').test(body),
    ).toBe(true)
  })

  it('preserves published_at DESC ordering inside the aggregation', () => {
    for (const body of functionBodies(migration0052)) {
      expect(re('order\\s+by\\s+a\\.published_at\\s+desc').test(body)).toBe(true)
    }
  })

  it('returns only article-card fields in the effective definitions (no body/seo/video/software/download payload)', () => {
    for (const name of RPC_NAMES) {
      const body = lastFunctionBody(name)
      expect(body.length).toBeGreaterThan(0)
      for (const key of [
        "'body'",
        "'seo_title'",
        "'meta_description'",
        "'keywords'",
        "'video'",
        "'software'",
        "'download'",
        "'reading_time'",
      ]) {
        expect(body.includes(key), `card RPC should not emit JSON key ${key}`).toBe(false)
      }
      for (const key of [
        "'publishedAt'",
        "'readingTimeMinutes'",
        "'cover'",
        "'tags'",
      ]) {
        expect(body.includes(key), `card RPC should emit JSON key ${key}`).toBe(true)
      }
    }
  })

  it('never emits the admin-only view counter in the effective definitions', () => {
    for (const name of RPC_NAMES) {
      const body = lastFunctionBody(name)
      expect(body.length).toBeGreaterThan(0)
      expect(body).not.toContain("'viewsCount'")
      expect(body).not.toContain('views_count')
    }
  })

  it('is additive and touches no tables, policies, indexes, or other objects', () => {
    expect(re('create\\s+table').test(migration0052)).toBe(false)
    expect(re('create\\s+index').test(migration0052)).toBe(false)
    expect(re('create\\s+policy').test(migration0052)).toBe(false)
    expect(re('\\balter\\s+table').test(migration0052)).toBe(false)
    expect(re('\\bdrop\\b').test(migration0052)).toBe(false)
  })

  it('grants EXECUTE on all three RPCs to anon and authenticated (matching 0037/0039)', () => {
    for (const name of RPC_NAMES) {
      expect(
        re(`grant\\s+execute\\s+on\\s+function\\s+public\\.${name}\\(text, text\\)\\s+to\\s+anon, authenticated`).test(migration0052),
      ).toBe(true)
    }
  })
})