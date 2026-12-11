import { describe, expect, it } from 'vitest'
import migration0086 from '../../supabase/migrations/0086_phase3_security_cleanup.sql?raw'
import migration0081 from '../../supabase/migrations/0081_account_deletion_and_profile_fields.sql?raw'

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('0086 phase 3 security cleanup contract', () => {
  it('revokes the internal email normaliser from every client role', () => {
    expect(
      re(
        'revoke\\s+execute\\s+on\\s+function\\s+public\\.normalize_account_email\\(text\\)\\s+from\\s+public,\\s*anon,\\s*authenticated',
      ).test(migration0086),
    ).toBe(true)
  })

  it('keeps the normaliser callable by SECURITY DEFINER server functions', () => {
    // account_email_hash is SECURITY DEFINER and runs as its owner, so it does
    // not depend on the client grant that 0086 removes.
    const fn =
      migration0081.match(
        /create or replace function public\.account_email_hash\([\s\S]*?\$\$;/,
      )?.[0] ?? ''
    expect(re('security definer').test(fn)).toBe(true)
    expect(re('public\\.normalize_account_email\\(p_email\\)').test(fn)).toBe(true)
  })

  it('does not broaden any other privilege', () => {
    const statements = migration0086.replace(/--[^\n]*/g, '')
    expect(re('\\bgrant\\b').test(statements)).toBe(false)
  })
})
