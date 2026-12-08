import { describe, expect, it } from 'vitest'
import migration0084 from '../../supabase/migrations/0084_site_visit_page_path_and_admin_listing.sql?raw'

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('0084 site visit page path/admin listing contract', () => {
  it('adds page_path column and index', () => {
    expect(re("add column if not exists page_path text").test(migration0084)).toBe(true)
    expect(re("create index if not exists site_visits_page_path_idx").test(migration0084)).toBe(true)
  })

  it('records sanitized page path and keeps country/path guards', () => {
    const fn = migration0084.match(/create or replace function public\.record_site_visit\([\s\S]*?\$\$;/)?.[0] ?? ''
    expect(re("p_page_path text default null").test(fn)).toBe(true)
    expect(re("left\\(nullif\\(btrim\\(coalesce\\(p_page_path, ''\\)\\), ''\\), 300\\)").test(fn)).toBe(true)
    expect(re("if v_path is not null and left\\(v_path, 1\\) <> '/' then").test(fn)).toBe(true)
    expect(re("insert into public\\.site_visits \\(visitor_id, country_code, visit_date, page_path\\)").test(fn)).toBe(true)
  })

  it('exposes admin-only top pages and recent listing without visitor_id', () => {
    const top = migration0084.match(/create or replace function public\.get_site_visit_top_pages\([\s\S]*?\$\$;/)?.[0] ?? ''
    const recent = migration0084.match(/create or replace function public\.get_site_visit_recent\([\s\S]*?\$\$;/)?.[0] ?? ''
    expect(re("where public\\.is_admin\\(\\)").test(top)).toBe(true)
    expect(re("where public\\.is_admin\\(\\)").test(recent)).toBe(true)
    expect(recent).not.toMatch(/visitor_id/)
    expect(re("returns table\\(visited_at timestamptz, visit_date date, country_code text, page_path text\\)").test(recent)).toBe(true)
  })
})
