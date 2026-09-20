import { describe, expect, it } from 'vitest'
import migration0066 from '../../supabase/migrations/0066_app_download_counter.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0066 (app download counter).
// The /app counter depends on:
//   - a single-row-per-app stats table, RLS enabled
//   - public READ only (no INSERT/UPDATE/DELETE policies, no DML grants to
//     anon/authenticated) — the total can never be set through REST
//   - a seed row initialized to 0 with ON CONFLICT DO NOTHING
//   - a hardened SECURITY DEFINER increment function with search_path = ''
//     that bumps the count with a single atomic UPDATE
//
// NOTE: This is structural coverage. Live verification against a real
// Supabase project is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('app download counter migration 0066 contract', () => {
  it('creates the single-counter stats table with a fixed app key', () => {
    expect(re('create\\s+table\\s+public\\.app_download_stats\\s*\\([\\s\\S]*?app_key\\s+text\\s+primary\\s+key').test(migration0066)).toBe(true)
    expect(re('download_count\\s+integer\\s+not\\s+null\\s+default\\s+0').test(migration0066)).toBe(true)
  })

  it('restricts the table to exactly one app key and non-negative counts', () => {
    expect(re("constraint\\s+app_download_stats_app_key_allowlist[\\s\\S]*?check\\s*\\(\\s*app_key\\s*=\\s*'tech-vision-dz-android'").test(migration0066)).toBe(true)
    expect(re('constraint\\s+app_download_stats_count_non_negative[\\s\\S]*?check\\s*\\(\\s*download_count\\s*>=\\s*0').test(migration0066)).toBe(true)
  })

  it('seeds the row at 0 without overwriting existing data', () => {
    expect(re("insert\\s+into\\s+public\\.app_download_stats\\s*\\(\\s*app_key,\\s*download_count\\s*\\)\\s*values\\s*\\(\\s*'tech-vision-dz-android'\\s*,\\s*0\\s*\\)\\s*on\\s+conflict\\s*\\(\\s*app_key\\s*\\)\\s+do\\s+nothing").test(migration0066)).toBe(true)
  })

  it('enables RLS and grants ONLY a public select', () => {
    expect(re('alter\\s+table\\s+public\\.app_download_stats\\s+enable\\s+row\\s+level\\s+security').test(migration0066)).toBe(true)
    expect(re('grant\\s+select\\s+on\\s+public\\.app_download_stats\\s+to\\s+anon,\\s+authenticated').test(migration0066)).toBe(true)
    expect(re('grant\\s+(insert|update|delete)\\s+on\\s+public\\.app_download_stats').test(migration0066)).toBe(false)
  })

  it('defines a public SELECT policy and NO write policies', () => {
    expect(re('create\\s+policy\\s+app_download_stats_select_public\\s+on\\s+public\\.app_download_stats\\s+for\\s+select').test(migration0066)).toBe(true)
    expect(re('app_download_stats\\s+for\\s+insert').test(migration0066)).toBe(false)
    expect(re('app_download_stats\\s+for\\s+update').test(migration0066)).toBe(false)
    expect(re('app_download_stats\\s+for\\s+delete').test(migration0066)).toBe(false)
  })

  it('hardens increment_app_download_count (SECURITY DEFINER, search_path pinned, atomic UPDATE)', () => {
    const fn = migration0066.match(/create or replace function public\.increment_app_download_count\([\s\S]*?\$\$;/)?.at(0)
    expect(fn).toBeDefined()
    expect(re('language\\s+plpgsql\\s+volatile\\s+security\\s+definer').test(fn ?? '')).toBe(true)
    expect(re("set\\s+search_path\\s*=\\s*''").test(fn ?? '')).toBe(true)
    expect(re('insert\\s+into\\s+public\\.app_download_stats').test(fn ?? '')).toBe(true)
    expect(re('on\\s+conflict\\s*\\(\\s*app_key\\s*\\)\\s+do\\s+nothing').test(fn ?? '')).toBe(true)
    expect(re('update\\s+public\\.app_download_stats\\s+set\\s+download_count\\s*=\\s*download_count\\s*\\+\\s*1').test(fn ?? '')).toBe(true)
    expect(re('returning\\s+download_count\\s+into\\s+v_count').test(fn ?? '')).toBe(true)
  })

  it('controls function execution (revoked from public, granted to anon/authenticated)', () => {
    expect(re('revoke\\s+execute\\s+on\\s+function\\s+public\\.increment_app_download_count\\(\\)\\s+from\\s+public').test(migration0066)).toBe(true)
    expect(re('grant\\s+execute\\s+on\\s+function\\s+public\\.increment_app_download_count\\(\\)\\s+to\\s+anon,\\s+authenticated').test(migration0066)).toBe(true)
  })
})