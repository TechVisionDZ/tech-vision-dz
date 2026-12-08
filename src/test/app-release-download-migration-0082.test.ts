import { describe, expect, it } from 'vitest'
import migration0082 from '../../supabase/migrations/0082_app_counters_download_events_release_gate.sql?raw'

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('0082 app counters/download events/release gate contract', () => {
  it('extends app key allowlist for tech-vision and noor', () => {
    expect(re("app_download_stats_app_key_allowlist[\\s\\S]*?'tech-vision-dz-android'[\\s\\S]*?'noor-android'").test(migration0082)).toBe(true)
  })

  it('seeds noor and sets baselines only when count is zero', () => {
    expect(re("insert into public\\.app_download_stats[\\s\\S]*?'noor-android',\\s*150[\\s\\S]*?on conflict").test(migration0082)).toBe(true)
    expect(re("where app_key = 'tech-vision-dz-android' and download_count = 0").test(migration0082)).toBe(true)
    expect(re("where app_key = 'noor-android' and download_count = 0").test(migration0082)).toBe(true)
  })

  it('defines keyed increment with fixed key validation and seed', () => {
    const fn = migration0082.match(/create or replace function public\.increment_app_download_count\(p_app_key text[\s\S]*?\$\$;/)?.[0] ?? ''
    expect(re("security definer").test(fn)).toBe(true)
    expect(re("set search_path = ''").test(fn)).toBe(true)
    expect(re("v_key := case[\\s\\S]*?'noor-android'[\\s\\S]*?'tech-vision-dz-android'").test(fn)).toBe(true)
    expect(re("v_seed := case when v_key = 'noor-android' then 150 else 80 end").test(fn)).toBe(true)
    expect(re("update public\\.app_download_stats[\\s\\S]*?download_count = download_count \\+ 1").test(fn)).toBe(true)
  })

  it('records app downloads via security definer function and logs privacy-safe event', () => {
    const fn = migration0082.match(/create or replace function public\.record_app_download\([\s\S]*?\$\$;/)?.[0] ?? ''
    expect(re("security definer").test(fn)).toBe(true)
    expect(re("set search_path = ''").test(fn)).toBe(true)
    expect(re("insert into public\\.download_events[\\s\\S]*?'app_download'").test(fn)).toBe(true)
    expect(re("v_country !~ '\\^\\[A-Z\\]\\{2\\}\\$'").test(fn)).toBe(true)
  })

  it('creates download_events with no PII columns and admin-only select RLS', () => {
    expect(re("create table if not exists public\\.download_events").test(migration0082)).toBe(true)
    const tableDef = migration0082.match(/create table if not exists public\.download_events[\s\S]*?\);/)?.[0] ?? ''
    expect(tableDef).not.toMatch(/ip_address|user_agent|fingerprint|visitor_id|account_id/i)
    expect(re("enable row level security").test(migration0082)).toBe(true)
    expect(re("create policy download_events_select_admin[\\s\\S]*?using \\(public\\.is_admin\\(\\)\\)").test(migration0082)).toBe(true)
  })

  it('gates official release URL behind authenticated RPC and allowlisted targets', () => {
    expect(re("create table if not exists public\\.app_release_targets").test(migration0082)).toBe(true)
    expect(re("app_release_targets_https_check check \\(release_url ~\\* '\\^https://'\\)").test(migration0082)).toBe(true)
    const fn = migration0082.match(/create or replace function public\.get_official_release_url\([\s\S]*?\$\$;/)?.[0] ?? ''
    expect(re("if auth\\.uid\\(\\) is null then[\\s\\S]*?authentication required").test(fn)).toBe(true)
    expect(re("select t\\.release_url into v_url[\\s\\S]*?from public\\.app_release_targets").test(fn)).toBe(true)
    expect(re("grant execute on function public\\.get_official_release_url\\(text\\) to authenticated").test(migration0082)).toBe(true)
  })
})
