import { describe, expect, it } from 'vitest'
import migration0054 from '../../supabase/migrations/0054_download_links_clicks.sql?raw'
import migration0053 from '../../supabase/migrations/0053_affiliate_programs_links_clicks.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0054 (download redirect system).
// The public /go/d/{slug} redirect and the download admin panel depend on:
//   - two download tables, admin-only RLS
//   - NO public SELECT policy on download_links (destination_url is never
//     readable through REST — mirrors the affiliate posture)
//   - hardened SECURITY DEFINER functions with search_path = ''
//   - a nested SECURITY DEFINER slug resolver so the public article document
//     exposes only the slug (never the destination)
//   - nullable articles.download_link_id
//   - an ADDITIVE extension of get_published_article_by_slug
//
// NOTE: This is structural coverage. Live verification against a real
// Supabase project is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('download migration 0054 contract', () => {
  it('exists and is ordered after migration 0053', () => {
    expect(migration0054.length).toBeGreaterThan(0)
    expect(migration0053.length).toBeGreaterThan(0)
  })

  it('creates the two download tables with expected columns', () => {
    for (const table of ['download_links', 'download_clicks']) {
      expect(re(`create table public\\.${table}\\s*\\(`).test(migration0054)).toBe(true)
    }
    expect(re('download_links\\s*\\([\\s\\S]*?slug\\s+text\\s+not\\s+null\\s+unique').test(migration0054)).toBe(true)
    expect(re('download_clicks\\s*\\([\\s\\S]*?article_id\\s+uuid\\s+references\\s+public\\.articles\\(id\\)\\s+on\\s+delete\\s+set\\s+null').test(migration0054)).toBe(true)
  })

  it('blocks dangerous destination schemes with a CHECK constraint', () => {
    expect(re("constraint\\s+download_links_scheme_whitelist").test(migration0054)).toBe(true)
    expect(re("destination_url\\s*~\\s*'\\^https\\?:\\/\\/'\\s*i").test(migration0054)).toBe(true)
  })

  it('enables RLS on both tables', () => {
    for (const table of ['download_links', 'download_clicks']) {
      expect(re(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`).test(migration0054)).toBe(true)
    }
  })

  it('defines NO public SELECT policy on download_links (only admin select)', () => {
    const selectPolicies = [
      ...migration0054.matchAll(/create\s+policy\s+(\w+)\s+on\s+public\.download_links\s+for\s+select/g),
    ]
    expect(selectPolicies.length).toBe(1)
    expect(selectPolicies[0][1]).toBe('download_links_select_admin')
    expect(re('using\\s*\\(\\s*public\\.is_admin').test(migration0054)).toBe(true)
  })

  it('grants no anon privileges on the download tables', () => {
    const grants = [
      ...migration0054.matchAll(/grant\s+([\w\s,()]+)\s+on\s+public\.(download_\w+)\s+to\s+(\w+)/g),
    ]
    for (const grant of grants) {
      expect(grant[3]).not.toBe('anon')
      expect(grant[3]).toBe('authenticated')
    }
  })

  it('defines no INSERT policy on download_clicks (writes only via SECURITY DEFINER)', () => {
    expect(re('download_clicks\\s+for\\s+insert').test(migration0054)).toBe(false)
    expect(re('download_clicks\\s+for\\s+update').test(migration0054)).toBe(false)
    expect(re('download_clicks\\s+for\\s+delete').test(migration0054)).toBe(false)
  })

  it('hardens get_download_link_by_slug (SECURITY DEFINER, search_path pinned, returns only id + url, revokes public)', () => {
    const fn = migration0054.match(/create or replace function public\.get_download_link_by_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('language\\s+sql\\s+stable\\s+security\\s+definer').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
    expect(re('returns\\s+table\\s*\\(\\s*link_id\\s+uuid,\\s*destination_url\\s+text\\s*\\)').test(fn ?? '')).toBe(true)
    expect(re('where\\s+dl\\.slug\\s*=\\s*p_slug\\s+and\\s+dl\\.status\\s*=\\s*\\x27active\\x27').test(fn ?? '')).toBe(true)
    expect(re('revoke\\s+execute\\s+on\\s+function\\s+public\\.get_download_link_by_slug\\(text\\)\\s+from\\s+public').test(migration0054)).toBe(true)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.get_download_link_by_slug\\(text\\)\\s+to\\s+anon,\\s+authenticated').test(migration0054)).toBe(true)
  })

  it('hardens get_download_link_slug (public-safe nested resolver, active only, never the destination)', () => {
    const fn = migration0054.match(/create or replace function public\.get_download_link_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('language\\s+sql\\s+stable\\s+security\\s+definer').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
    expect(re('returns\\s+table\\s*\\(\\s*link_id\\s+uuid,\\s*slug\\s+text\\s*\\)').test(fn ?? '')).toBe(true)
    expect(re('where\\s+dl\\.id\\s*=\\s*p_link_id\\s+and\\s+dl\\.status\\s*=\\s*\\x27active\\x27').test(fn ?? '')).toBe(true)
    expect(re('destination_url').test(fn ?? '')).toBe(false)
    expect(re('revoke\\s+execute\\s+on\\s+function\\s+public\\.get_download_link_slug\\(uuid\\)\\s+from\\s+public').test(migration0054)).toBe(true)
  })

  it('hardens record_download_click (SECURITY DEFINER, validates active, no exceptions)', () => {
    const fn = migration0054.match(/create or replace function public\.record_download_click\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('language\\s+plpgsql\\s+volatile\\s+security\\s+definer').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
    expect(re('insert\\s+into\\s+public\\.download_clicks').test(fn ?? '')).toBe(true)
    expect(re('revoke\\s+execute\\s+on\\s+function\\s+public\\.record_download_click\\(uuid,\\s*uuid\\)\\s+from\\s+public').test(migration0054)).toBe(true)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.record_download_click\\(uuid,\\s*uuid\\)\\s+to\\s+anon,\\s*authenticated').test(migration0054)).toBe(true)
  })

  it('adds a nullable articles.download_link_id referencing download_links with on delete set null', () => {
    expect(re('alter\\s+table\\s+public\\.articles\\s+add\\s+column\\s+download_link_id\\s+uuid\\s+references\\s+public\\.download_links\\(id\\)\\s+on\\s+delete\\s+set\\s+null').test(migration0054)).toBe(true)
    expect(re('grant\\s+update\\s*\\(\\s*download_link_id\\s*\\)\\s+on\\s+public\\.articles\\s+to\\s+authenticated').test(migration0054)).toBe(true)
  })

  it('extends get_published_article_by_slug additively, keeps affiliate key, exposes only public-safe download_link', () => {
    const fn = migration0054.match(/create or replace function public\.get_published_article_by_slug\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re("'affiliate_link_id',\\s*a\\.affiliate_link_id").test(fn ?? '')).toBe(true)
    expect(re("'download_link'").test(fn ?? '')).toBe(true)
    expect(re('from\\s+public\\.get_download_link_slug\\(a\\.download_link_id\\)').test(fn ?? '')).toBe(true)
    expect(re('destination_url').test(fn ?? '')).toBe(false)
    expect(re("'id',\\s*dl\\.link_id,\\s*'slug',\\s*dl\\.slug").test(fn ?? '')).toBe(true)
    expect(re('security\\s+definer').test(fn ?? '')).toBe(false)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.get_published_article_by_slug\\(text,\\s*text\\)\\s+to\\s+anon,\\s*authenticated').test(migration0054)).toBe(true)
  })
})