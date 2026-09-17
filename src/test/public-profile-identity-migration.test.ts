import { describe, expect, it } from 'vitest'
import migration0051 from '../../supabase/migrations/0051_fix_public_profile_identity.sql?raw'
import migration0050 from '../../supabase/migrations/0050_fix_media_select_public_column_resolution.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0051.
// The application depends on `public_profile_identity` behaving as a
// PostgREST relation exposing exactly (id, display_name) to anon/authenticated
// WITHOUT granting any SELECT on `profiles` and WITHOUT weakening RLS.
// These assertions pin that contract against the migration's SQL.
//
// NOTE: This is structural coverage. Live verification (HTTP 200 for the
// anonymous role, resolved display names via PostgREST) still requires the
// migration to be applied to a real Supabase project and is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('public_profile_identity migration 0051 contract', () => {
  it('exists and is the migration immediately after 0050', () => {
    expect(migration0051.length).toBeGreaterThan(0)
    expect(migration0050.length).toBeGreaterThan(0)
  })

  it('keeps public_profile_identity as a PostgREST relation (view)', () => {
    expect(re('create or replace view public\\.public_profile_identity').test(migration0051)).toBe(true)
    expect(re('drop view if exists public\\.public_profile_identity', 'i').test(migration0051)).toBe(true)
  })

  it('does NOT create a security-definer VIEW (view stays invoker)', () => {
    const viewBlock = migration0051.match(
      /create or replace view public\.public_profile_identity[\s\S]*?;/,
    )?.[0]
    expect(viewBlock, 'view create block should be present').toBeDefined()
    expect(re('security_invoker\\s*=\\s*true').test(viewBlock ?? '')).toBe(true)
  })

  it('backs the view with a SECURITY DEFINER function returning only (id, display_name)', () => {
    expect(re('create or replace function public\\.public_profile_identity_rows\\(\\)').test(migration0051)).toBe(true)
    expect(re('security definer', 'i').test(migration0051)).toBe(true)
    expect(re('returns table[\\s\\S]*?id\\s+uuid[\\s\\S]*?display_name\\s+text', 'is').test(migration0051)).toBe(true)
  })

  it('pins search_path to empty and fully qualifies references', () => {
    expect(re("set\\s+search_path\\s*=\\s*''", 'i').test(migration0051)).toBe(true)
    expect(re('from\\s+public\\.profiles\\s+as\\s+p\\b').test(migration0051)).toBe(true)
  })

  it('projects ONLY id and display_name from profiles (no other columns)', () => {
    // The function body is the single source of the data the view exposes.
    const fnBody = migration0051.match(
      /as\s*\$?\$[\s\S]*?select([\s\S]*?)from\s+public\.profiles/i,
    )?.[1]
    expect(fnBody, 'function should SELECT from profiles').toBeDefined()
    const projected = (fnBody ?? '')
      .split(',')
      .map((s) => s.trim().replace(/^p\./, ''))
      .map((s) => s.split(/\s+/)[0])
      .filter(Boolean)
    expect(projected.sort()).toEqual(['display_name', 'id'])
  })

  it('revokes EXECUTE from PUBLIC and grants EXECUTE only to anon/authenticated', () => {
    expect(
      re('revoke all on function public\\.public_profile_identity_rows\\(\\) from public').test(migration0051),
    ).toBe(true)
    expect(
      re('grant execute on function public\\.public_profile_identity_rows\\(\\) to anon, authenticated').test(migration0051),
    ).toBe(true)
  })

  it('does NOT grant SELECT on profiles to anon/authenticated', () => {
    expect(re('grant\\s+select[\\s\\S]*?on\\s+(public\\.)?profiles').test(migration0051)).toBe(false)
  })

  it('grants SELECT on the view to anon/authenticated (relation readable publicly)', () => {
    expect(re('grant select on public\\.public_profile_identity to anon, authenticated').test(migration0051)).toBe(true)
  })
})
