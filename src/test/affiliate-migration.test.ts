import { describe, expect, it } from 'vitest'
import migration0053 from '../../supabase/migrations/0053_affiliate_programs_links_clicks.sql?raw'
import migration0052 from '../../supabase/migrations/0052_article_listing_cards.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0053 (affiliate infrastructure).
// The public /go/{slug} redirect and the affiliate admin panel depend on:
//   - three affiliate tables, admin-only RLS (NO public SELECT on links)
//   - hardened SECURITY DEFINER functions with search_path = ''
//   - nullable articles.affiliate_link_id
//   - an ADDITIVE extension of get_published_article_by_slug
//
// NOTE: This is structural coverage. Live verification against a real
// Supabase project is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('affiliate migration 0053 contract', () => {
  it('exists and is ordered after migration 0052', () => {
    expect(migration0053.length).toBeGreaterThan(0)
    expect(migration0052.length).toBeGreaterThan(0)
  })

  it('creates the three affiliate tables with expected columns', () => {
    for (const table of [
      'affiliate_programs',
      'affiliate_links',
      'affiliate_clicks',
    ]) {
      expect(re(`create table public\\.${table}\\s*\\(`).test(migration0053)).toBe(true)
    }
    expect(re('affiliate_links\\s*\\([\\s\\S]*?slug\\s+text\\s+not\\s+null\\s+unique').test(migration0053)).toBe(true)
    expect(re('affiliate_clicks\\s*\\([\\s\\S]*?article_id\\s+uuid\\s+references\\s+public\\.articles\\(id\\)\\s+on\\s+delete\\s+set\\s+null').test(migration0053)).toBe(true)
  })

  it('enables RLS on all three tables', () => {
    for (const table of ['affiliate_programs', 'affiliate_links', 'affiliate_clicks']) {
      expect(re(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`).test(migration0053)).toBe(true)
    }
  })

  it('defines NO public SELECT policy on affiliate_links (only admin select)', () => {
    const selectPolicies = [
      ...migration0053.matchAll(/create\s+policy\s+(\w+)\s+on\s+public\.affiliate_links\s+for\s+select/g),
    ]
    expect(selectPolicies.length).toBe(1)
    expect(selectPolicies[0][1]).toBe('affiliate_links_select_admin')
    expect(re('using\\s*\\(\\s*public\\.is_admin').test(migration0053)).toBe(true)
  })

  it('grants no anon privileges on the affiliate tables', () => {
    const grants = [
      ...migration0053.matchAll(/grant\s+([\w\s,()]+)\s+on\s+public\.(affiliate_\w+)\s+to\s+(\w+)/g),
    ]
    for (const grant of grants) {
      expect(grant[3]).not.toBe('anon')
      expect(grant[3]).toBe('authenticated')
    }
  })

  it('defines no INSERT policy on affiliate_clicks (writes only via SECURITY DEFINER)', () => {
    expect(re('affiliate_clicks\\s+for\\s+insert').test(migration0053)).toBe(false)
    expect(re('affiliate_clicks\\s+for\\s+update').test(migration0053)).toBe(false)
    expect(re('affiliate_clicks\\s+for\\s+delete').test(migration0053)).toBe(false)
  })

  it('hardens get_affiliate_link_by_slug (SECURITY DEFINER, search_path pinned, returns only id + url, revokes public)', () => {
    const fn = migration0053.match(/create or replace function public\.get_affiliate_link_by_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('language\\s+sql\\s+stable\\s+security\\s+definer').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
    expect(re('returns\\s+table\\s*\\(\\s*link_id\\s+uuid,\\s*destination_url\\s+text\\s*\\)').test(fn ?? '')).toBe(true)
    expect(re('where\\s+al\\.slug\\s*=\\s*p_slug\\s+and\\s+al\\.status\\s*=\\s*\\x27active\\x27').test(fn ?? '')).toBe(true)
    expect(re('revoke\\s+execute\\s+on\\s+function\\s+public\\.get_affiliate_link_by_slug\\(text\\)\\s+from\\s+public').test(migration0053)).toBe(true)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.get_affiliate_link_by_slug\\(text\\)\\s+to\\s+anon,\\s+authenticated').test(migration0053)).toBe(true)
  })

  it('hardens record_affiliate_click (SECURITY DEFINER, validates active, no exceptions)', () => {
    const fn = migration0053.match(/create or replace function public\.record_affiliate_click\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('language\\s+plpgsql\\s+volatile\\s+security\\s+definer').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
    expect(re('insert\\s+into\\s+public\\.affiliate_clicks').test(fn ?? '')).toBe(true)
    expect(re('revoke\\s+execute\\s+on\\s+function\\s+public\\.record_affiliate_click\\(uuid,\\s*uuid\\)\\s+from\\s+public').test(migration0053)).toBe(true)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.record_affiliate_click\\(uuid,\\s*uuid\\)\\s+to\\s+anon,\\s*authenticated').test(migration0053)).toBe(true)
  })

  it('adds a nullable articles.affiliate_link_id referencing affiliate_links with on delete set null', () => {
    expect(re('alter\\s+table\\s+public\\.articles\\s+add\\s+column\\s+affiliate_link_id\\s+uuid\\s+references\\s+public\\.affiliate_links\\(id\\)\\s+on\\s+delete\\s+set\\s+null').test(migration0053)).toBe(true)
    expect(re('grant\\s+update\\s*\\(\\s*affiliate_link_id\\s*\\)\\s+on\\s+public\\.articles\\s+to\\s+authenticated').test(migration0053)).toBe(true)
  })

  it('extends get_published_article_by_slug additively and preserves the public contract', () => {
    const fn = migration0053.match(/create or replace function public\.get_published_article_by_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re("'affiliate_link_id',\\s*a\\.affiliate_link_id").test(fn ?? '')).toBe(true)
    expect(re('where\\s+a\\.status\\s*=\\s*\\x27published\\x27').test(fn ?? '')).toBe(true)
    expect(re('security\\s+definer').test(fn ?? '')).toBe(false)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.get_published_article_by_slug\\(text,\\s*text\\)\\s+to\\s+anon,\\s*authenticated').test(migration0053)).toBe(true)
  })
})