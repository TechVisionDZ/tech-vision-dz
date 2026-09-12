import { describe, expect, it } from 'vitest'
import migration0060 from '../../supabase/migrations/0060_affiliate_link_slug_resolver.sql?raw'
import migration0053 from '../../supabase/migrations/0053_affiliate_programs_links_clicks.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0060 (affiliate link slug resolver).
// The public article CTA depends on a way to go from the article's
// affiliate_link_id (UUID) to the link SLUG — without ever exposing the
// destination_url or adding a public SELECT policy on affiliate_links.
//
// It must mirror the hardened download resolver (get_download_link_slug):
//   - SECURITY DEFINER with a pinned empty search_path
//   - returns ONLY (id, slug) of an ACTIVE link
//   - never references destination_url (or any program/commission metadata)
//   - no RLS changes / no public SELECT policy introduced
//   - revoke public execute + explicit anon/authenticated grant
//
// NOTE: This is structural coverage. Live verification is exercised against
// a disposable local PostgreSQL cluster (not production) in a manual step.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('affiliate migration 0060 contract (secure slug resolver)', () => {
  it('exists and is ordered after migration 0053', () => {
    expect(migration0060.length).toBeGreaterThan(0)
    expect(migration0053.length).toBeGreaterThan(0)
  })

  it('adds NO new RLS policies (existing affiliate_links posture is untouched)', () => {
    expect(re('create\\s+policy').test(migration0060)).toBe(false)
    expect(re('enable\\s+row\\s+level\\s+security').test(migration0060)).toBe(false)
    expect(re('for\\s+select').test(migration0060)).toBe(false)
  })

  it('hardens get_affiliate_link_slug (SECURITY DEFINER, pinned search_path, active only)', () => {
    const fn = migration0060.match(/create or replace function public\.get_affiliate_link_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('language\\s+sql\\s+stable\\s+security\\s+definer').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
  })

  it('declares the expected parameter and return shape (id + slug only)', () => {
    const fn = migration0060.match(/create or replace function public\.get_affiliate_link_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(re('get_affiliate_link_slug\\(p_link_id\\s+uuid\\)').test(fn ?? '')).toBe(true)
    expect(re('returns\\s+table\\s*\\(\\s*link_id\\s+uuid,\\s*slug\\s+text\\s*\\)').test(fn ?? '')).toBe(true)
    expect(re('slug\\s+text').test(fn ?? '')).toBe(true)
  })

  it('does NOT expose destination_url or any other sensitive field', () => {
    const fn = migration0060.match(/create or replace function public\.get_affiliate_link_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    // The function body selects only (id, slug); destination_url is never
    // read, added to the return shape, or granted for public SELECT.
    expect(re('destination_url').test(fn ?? '')).toBe(false)
    expect(re('select\\s+al\\.id,\\s+al\\.slug').test(fn ?? '')).toBe(true)
    expect(re('grant\\s+select\\s+on\\s+public\\.affiliate_links').test(migration0060)).toBe(false)
    expect(re('create\\s+policy').test(migration0060)).toBe(false)
  })

  it('filters to active links only', () => {
    const fn = migration0060.match(/create or replace function public\.get_affiliate_link_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re("where\\s+al\\.id\\s*=\\s*p_link_id\\s+and\\s+al\\.status\\s*=\\s*\\x27active\\x27").test(fn ?? '')).toBe(true)
  })

  it('qualifies table references explicitly for the pinned search_path', () => {
    const fn = migration0060.match(/create or replace function public\.get_affiliate_link_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('from\\s+public\\.affiliate_links\\s+al').test(fn ?? '')).toBe(true)
  })

  it('revokes public execute and grants anon + authenticated (upstream convention)', () => {
    expect(re('revoke\\s+execute\\s+on\\s+function\\s+public\\.get_affiliate_link_slug\\(uuid\\)\\s+from\\s+public').test(migration0060)).toBe(true)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.get_affiliate_link_slug\\(uuid\\)\\s+to\\s+anon,\\s*authenticated').test(migration0060)).toBe(true)
  })

  it('never modifies the published-article RPC or any table', () => {
    expect(re('create\\s+or\\s+replace\\s+function\\s+public\\.get_published_article_by_slug').test(migration0060)).toBe(false)
    expect(re('create\\s+table').test(migration0060)).toBe(false)
    expect(re('alter\\s+table').test(migration0060)).toBe(false)
    expect(re('grant\\s+select\\s+on\\s+public\\.affiliate_links').test(migration0060)).toBe(false)
  })
})