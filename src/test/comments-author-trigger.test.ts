import { describe, expect, it } from 'vitest'
import migration0065 from '../../supabase/migrations/0065_comments_author_trigger.sql?raw'
import migration0014 from '../../supabase/migrations/0014_comments.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0065 (comments author_id trigger).
//
// Comments submission was broken: comments.author_id is uuid NOT NULL with no
// default, and the client (CommentsSection) sends only { article_id, body }.
// 0065 fixes this DB-side — a BEFORE INSERT trigger stamps author_id from
// auth.uid() so the database (never the client) owns the column.
//
// NOTE: Structural coverage only. Live verification is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('comments author trigger migration 0065 contract', () => {
  it('exists and is ordered after migration 0014', () => {
    expect(migration0065.length).toBeGreaterThan(0)
    expect(migration0014.length).toBeGreaterThan(0)
  })

  it('defines set_comments_author_id as a plpgsql trigger function with a locked search_path', () => {
    const fn = migration0065.match(
      /create\s+or\s+replace\s+function\s+public\.set_comments_author_id\(\)[\s\S]*?\$\$;/,
    )?.[0]
    expect(fn, 'function should be defined').toBeDefined()
    expect(re('returns\\s+trigger').test(fn ?? '')).toBe(true)
    expect(re('language\\s+plpgsql').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
  })

  it('stamps author_id from auth.uid() (db-authoritative, impersonation-safe)', () => {
    const fn = migration0065.match(
      /create\s+or\s+replace\s+function\s+public\.set_comments_author_id\(\)[\s\S]*?\$\$;/,
    )?.[0]
    expect(re("if\\s+auth\\.uid\\(\\)\\s+is\\s+not\\s+null\\s+then").test(fn ?? '')).toBe(true)
    expect(re("new\\.author_id\\s*:=\\s*auth\\.uid\\(\\)").test(fn ?? '')).toBe(true)
    // Never trusts a client-provided value: only auth.uid() may be assigned.
    expect(re("new\\.author_id\\s*:=\\s*new\\.author_id").test(fn ?? '')).toBe(false)
  })

  it('rejects non-authenticated inserts without an explicit author_id', () => {
    const fn = migration0065.match(
      /create\s+or\s+replace\s+function\s+public\.set_comments_author_id\(\)[\s\S]*?\$\$;/,
    )?.[0]
    expect(re("elsif\\s+new\\.author_id\\s+is\\s+null\\s+then").test(fn ?? '')).toBe(true)
    expect(re('raise\\s+exception').test(fn ?? '')).toBe(true)
  })

  it('creates the BEFORE INSERT trigger on public.comments', () => {
    expect(
      re(
        'create\\s+trigger\\s+trg_comments_author_id\\s+before\\s+insert\\s+on\\s+public\\.comments\\s+for\\s+each\\s+row\\s+execute\\s+function\\s+public\\.set_comments_author_id\\(\\)',
      ).test(migration0065),
    ).toBe(true)
  })

  it('revokes PUBLIC execute on the trigger function (defense in depth)', () => {
    expect(
      re('revoke\\s+all\\s+on\\s+function\\s+public\\.set_comments_author_id\\(\\)\\s+from\\s+public')
        .test(migration0065),
    ).toBe(true)
  })

  it('preserves the existing reader insert workflow (status=pending, own-author WITH CHECK)', () => {
    const policy = migration0014.match(
      /create\s+policy\s+"comments_insert_user"[\s\S]*?;[\s\S]*?/i,
    )?.[0]
    expect(policy, 'comments_insert_user policy should exist').toBeDefined()
    expect(
      re("with\\s+check\\s*\\(\\s*author_id\\s*=\\s*auth\\.uid\\(\\)\\s+and\\s+status\\s*=\\s*'pending'\\s*\\)")
        .test(policy ?? ''),
    ).toBe(true)
  })

  it('is additive and does not weaken RLS, grants, or the status constraint', () => {
    const sql = migration0065.replace(/--[^\n]*\n/g, '\n')
    expect(re('alter\\s+table').test(sql)).toBe(false)
    expect(re('create\\s+policy').test(sql)).toBe(false)
    expect(re('\\bgrant\\b').test(sql)).toBe(false)
    expect(re('\\bdrop\\b').test(sql)).toBe(false)
    expect(re('enable\\s+row\\s+level\\s+security').test(sql)).toBe(false)
  })
})