import { describe, expect, it } from 'vitest'
import migration0085 from '../../supabase/migrations/0085_phase2_production_hardening.sql?raw'

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('0085 Phase 2 production hardening contract', () => {
  it('allows hidden moderation status without dropping existing statuses', () => {
    expect(
      re(
        "add constraint comments_status_check\\s+check\\s*\\(status in \\('pending', 'approved', 'rejected', 'hidden', 'deleted'\\)\\)\\s+not valid[\\s\\S]*?validate constraint comments_status_check",
      ).test(migration0085),
    ).toBe(true)
  })

  it('blocks owners from changing every protected comment field while preserving admins', () => {
    const fn =
      migration0085.match(
        /create or replace function public\.guard_comment_owner_update\([\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(re('if public\\.is_admin\\(\\) then\\s+return new').test(fn)).toBe(true)
    for (const field of [
      'id',
      'author_id',
      'article_id',
      'parent_id',
      'status',
      'created_at',
      'moderated_by',
      'moderated_at',
    ]) {
      expect(fn).toMatch(new RegExp(`new\\.${field} is distinct from old\\.${field}`, 'i'))
    }
    expect(fn).toMatch(/new\.updated_at = now\(\)/i)
  })

  it('returns like counts only for approved comments', () => {
    const fn =
      migration0085.match(
        /create or replace function public\.get_comment_like_counts\([\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(fn).toMatch(/join public\.comments c/i)
    expect(fn).toMatch(/c\.status = 'approved'/i)
    expect(migration0085).toMatch(
      /grant execute on function public\.get_comment_like_counts\(uuid\[\]\) to anon, authenticated/i,
    )
  })

  it('normalizes and rejects sensitive or malformed tracked paths', () => {
    const fn =
      migration0085.match(
        /create or replace function public\.normalize_public_tracking_path\([\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(fn).toMatch(/split_part\(split_part\(v_path, '\?', 1\), '#', 1\)/i)
    expect(fn).toMatch(
      /left\(split_part\(split_part\(v_path, '\?', 1\), '#', 1\), 300\)/i,
    )
    expect(fn).toMatch(/left\(v_path, 2\) = '\/\/'/i)
    expect(fn).toMatch(/\[\[:cntrl:\]\]/i)
    expect(fn).toMatch(/\^\//)
    expect(fn).toContain("^/(auth|account|admin)(/|$)")
    expect(migration0085).toMatch(
      /revoke all on function public\.normalize_public_tracking_path\(text\) from public, anon, authenticated/i,
    )
  })

  it('validates UUID visitor IDs and keeps site-visit overloads unambiguous', () => {
    const threeArgs =
      migration0085.match(
        /create or replace function public\.record_site_visit\(\s*p_visitor_id text,\s*p_country_code text,\s*p_page_path text\s*\)[\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(threeArgs).toMatch(/v_visitor_id !~ '\^\[0-9a-f\]/i)
    expect(threeArgs).toMatch(/normalize_public_tracking_path\(p_page_path\)/i)
    const twoArgs =
      migration0085.match(
        /create or replace function public\.record_site_visit\(\s*p_visitor_id text,\s*p_country_code text default null\s*\)[\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(twoArgs).toMatch(/record_site_visit\(p_visitor_id, p_country_code, null\)/i)
    expect(threeArgs).not.toMatch(/default/i)
    expect(migration0085).toMatch(
      /grant execute on function public\.record_site_visit\(text, text, text\) to anon, authenticated/i,
    )
    expect(migration0085).toMatch(
      /grant execute on function public\.record_site_visit\(text, text\) to anon, authenticated/i,
    )
  })

  it('rejects unknown counter keys and revokes direct public increment access', () => {
    const fn =
      migration0085.match(
        /create or replace function public\.increment_app_download_count\(p_app_key text\)[\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(fn).toMatch(/if v_key not in \('tech-vision-dz-android', 'noor-android'\)/i)
    expect(fn).toMatch(/raise exception 'invalid app key'/i)
    expect(fn).not.toMatch(/p_app_key text default/i)
    expect(migration0085).toMatch(
      /revoke execute on function public\.increment_app_download_count\(text\) from public, anon, authenticated/i,
    )
    expect(migration0085).toMatch(
      /revoke execute on function public\.increment_app_download_count\(\) from public, anon, authenticated/i,
    )
  })

  it('keeps event-based public counters and sanitizes stored source paths', () => {
    const fn =
      migration0085.match(
        /create or replace function public\.record_app_download\([\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(fn).toMatch(/normalize_public_tracking_path\(p_source_path\)/i)
    expect(fn).toMatch(/increment_app_download_count\(v_key\)/i)
    expect(fn).toMatch(/insert into public\.download_events/i)
    expect(migration0085).toMatch(
      /grant execute on function public\.record_app_download\(text, text, text\) to anon, authenticated/i,
    )
    expect(migration0085).not.toMatch(
      /update public\.app_download_stats\s+set download_count = (80|150)/i,
    )
  })

  it('drops the defaulted overloads before recreating the hardened signatures', () => {
    const dropVisit = migration0085.search(
      /drop function if exists public\.record_site_visit\(text, text, text\);/i,
    )
    const createVisit = migration0085.search(
      /create or replace function public\.record_site_visit\(\s*p_visitor_id text,\s*p_country_code text,\s*p_page_path text\s*\)/i,
    )
    expect(dropVisit).toBeGreaterThan(-1)
    expect(createVisit).toBeGreaterThan(dropVisit)

    const dropIncrement = migration0085.search(
      /drop function if exists public\.increment_app_download_count\(text\);/i,
    )
    const createIncrement = migration0085.search(
      /create or replace function public\.increment_app_download_count\(p_app_key text\)/i,
    )
    expect(dropIncrement).toBeGreaterThan(-1)
    expect(createIncrement).toBeGreaterThan(dropIncrement)
  })

  it('keeps hardened function security attributes and limits drops to the two overloads', () => {
    const visit =
      migration0085.match(
        /create or replace function public\.record_site_visit\(\s*p_visitor_id text,\s*p_country_code text,\s*p_page_path text\s*\)[\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(visit).toMatch(/security definer/i)
    expect(visit).toMatch(/set search_path = ''/i)
    expect(visit).not.toMatch(/default/i)

    const increment =
      migration0085.match(
        /create or replace function public\.increment_app_download_count\(p_app_key text\)[\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(increment).toMatch(/security definer/i)
    expect(increment).toMatch(/set search_path = ''/i)
    expect(increment).not.toMatch(/default/i)

    const drops = Array.from(migration0085.matchAll(/drop\s+function[^;]*;/gi))
    expect(drops).toHaveLength(2)
    expect(drops[0][0]).toMatch(/record_site_visit\(text,\s*text,\s*text\)/i)
    expect(drops[1][0]).toMatch(/increment_app_download_count\(text\)/i)
    expect(migration0085).not.toMatch(/drop\s+table/i)
  })
})
