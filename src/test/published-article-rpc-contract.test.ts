import { describe, expect, it } from 'vitest'

// ---------------------------------------------------------------------------
// Contract test for public.get_published_article_by_slug(p_slug text, p_lang
// text default 'arq').
//
// The published-article page (src/pages/ArticlePage.tsx) consumes exactly this
// function. Its JSONB document is mapped by mapRpcArticle in
// src/lib/supabase/queries/articles.ts, which reads every key in CONTRACT_KEYS.
//
// History: 0037 base -> 0039 +video/software/download -> 0053 +affiliate_link_id
// (dropped extras) -> 0054 +download_link (still missing extras) -> 0055
// restored video/software -> 0056 dropped ALL extras again. Every accidental
// drop was a silent live feature regression, so this test scans ALL migrations
// in order, takes the LAST definition of the function, and asserts it exposes
// the complete canonical key set. Any future CREATE OR REPLACE FUNCTION that
// forgets a key fails here before it can be deployed.
//
// Migration 0068 intentionally REMOVED `views_count` from the document: view
// statistics are admin-only and must never be serialized to public clients.
// The key set below therefore lists exactly the public + SEO keys.
//
// NOTE: This is structural coverage. Live verification against a real Supabase
// project is not exercised here.
// ---------------------------------------------------------------------------

// Canonical top-level JSON keys of the published-article RPC document, in the
// order emitted by the function. Mirrors the 0056 base keys plus the extras
// restored by migration 0059 (affiliate_link_id, download_link, video,
// software, download) and matches the shape consumed by mapRpcArticle.
const CONTRACT_KEYS = [
  'id',
  'status',
  'featured',
  'published_at',
  'reading_time_minutes',
  'author_id',
  'category_id',
  'affiliate_link_id',
  'download_link',
  'translation',
  'author',
  'category',
  'tags',
  'cover',
  'video',
  'software',
  'download',
] as const

const RPC = 'public.get_published_article_by_slug'

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

type MigrationText = { name: string; content: string }

function migrationsInOrder(): MigrationText[] {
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

// Migration whose content contains the most recent CREATE OR REPLACE of the
// function. The body of that last definition is the effective deployed shape.
function lastFunctionMigration(
  migrations: MigrationText[],
  functionName: string,
): MigrationText | null {
  const pattern = re(
    `create\\s+or\\s+replace\\s+function\\s+${functionName}\\(`,
  )
  let last: MigrationText | null = null
  for (const migration of migrations) {
    if (pattern.test(migration.content)) {
      last = migration
    }
  }
  return last
}

// Full text of the last definition, from `create or replace function` through
// the terminating `$$;`.
function lastFunctionDefinition(
  migrations: MigrationText[],
  functionName: string,
): string | null {
  const pattern = new RegExp(
    `create\\s+or\\s+replace\\s+function\\s+${functionName}\\([\\s\\S]*?\\$\\$;`,
    'gi',
  )
  let last: string | null = null
  for (const migration of migrations) {
    const matches = [...migration.content.matchAll(pattern)]
    if (matches.length > 0) {
      last = matches[matches.length - 1][0]
    }
  }
  return last
}

function stringLiteralEnd(text: string, start: number): number {
  let index = start + 1
  while (index < text.length) {
    if (text[index] === "'") {
      if (text[index + 1] === "'") {
        index += 2
        continue
      }
      return index
    }
    index += 1
  }
  return text.length - 1
}

const JSON_KEY = /^[a-z_][a-z0-9_]*$/

// Collects the top-level keys of the OUTER jsonb_build_object(...) in the
// function body. Nested build objects and subqueries sit below depth 0, and
// non-key string literals ('[]', '', 'embed', ...) are filtered out by the
// identifier shape so only the document keys are returned.
function topLevelJsonbKeys(functionText: string): string[] {
  const dollarQuote = functionText.indexOf('as $$')
  if (dollarQuote < 0) {
    return []
  }
  const bodyStart = functionText.indexOf('$$', dollarQuote) + 2
  const bodyEnd = functionText.lastIndexOf('$$')
  const body = functionText.slice(bodyStart, bodyEnd)
  const open = body.indexOf('jsonb_build_object(')
  if (open < 0) {
    return []
  }
  const source = body.slice(open + 'jsonb_build_object('.length)
  const keys: string[] = []
  let depth = 0
  let index = 0
  while (index < source.length) {
    const char = source[index]
    if (char === "'") {
      const end = stringLiteralEnd(source, index)
      const literal = source.slice(index + 1, end)
      if (depth === 0 && JSON_KEY.test(literal)) {
        keys.push(literal)
      }
      index = end + 1
      continue
    }
    if (char === '(') {
      depth += 1
      index += 1
      continue
    }
    if (char === ')') {
      depth -= 1
      index += 1
      if (depth < 0) {
        break
      }
      continue
    }
    if (char === '-' && source[index + 1] === '-') {
      const newline = source.indexOf('\n', index)
      index = newline < 0 ? source.length : newline + 1
      continue
    }
    if (char === '/' && source[index + 1] === '*') {
      const close = source.indexOf('*/', index + 2)
      index = close < 0 ? source.length : close + 2
      continue
    }
    index += 1
  }
  return keys
}

describe('published article RPC contract', () => {
  it('finds a final definition of the RPC across all migrations', () => {
    const migration = lastFunctionMigration(migrationsInOrder(), RPC)
    expect(migration).not.toBeNull()
    expect(migration?.name.startsWith('00')).toBe(true)
    expect(lastFunctionDefinition(migrationsInOrder(), RPC)).not.toBeNull()
  })

  it('exposes the complete canonical key set in the final definition', () => {
    const definition = lastFunctionDefinition(migrationsInOrder(), RPC)
    expect(definition).not.toBeNull()
    expect(topLevelJsonbKeys(definition ?? '')).toEqual([...CONTRACT_KEYS])
  })

  it('keeps the nested SECURITY DEFINER download resolver and never exposes the destination', () => {
    const definition = lastFunctionDefinition(migrationsInOrder(), RPC)
    expect(definition).not.toBeNull()
    expect(re('from\\s+public\\.get_download_link_slug\\(a\\.download_link_id\\)').test(definition ?? '')).toBe(true)
    expect(re('destination_url').test(definition ?? '')).toBe(false)
  })

  it('never reads or emits the admin-only view counter', () => {
    const definition = lastFunctionDefinition(migrationsInOrder(), RPC)
    expect(definition).not.toBeNull()
    expect(re('views_count').test(definition ?? '')).toBe(false)
  })

  it('keeps published_at for feed ordering and SEO', () => {
    const definition = lastFunctionDefinition(migrationsInOrder(), RPC)
    expect(definition).not.toBeNull()
    expect(re("'published_at',\\s*a\\.published_at").test(definition ?? '')).toBe(true)
  })

  it('restates the public execute grants on the final migration', () => {
    const migration = lastFunctionMigration(migrationsInOrder(), RPC)
    expect(migration).not.toBeNull()
    expect(
      re(
        'grant\\s+execute\\s+on\\s+function\\s+public\\.get_published_article_by_slug\\(text,\\s*text\\)\\s+to\\s+anon,\\s*authenticated',
      ).test(migration?.content ?? ''),
    ).toBe(true)
  })
})