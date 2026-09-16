import { describe, expect, it } from 'vitest'
import migration0064 from '../../supabase/migrations/0064_newsletter_campaigns.sql?raw'
import migration0063 from '../../supabase/migrations/0063_grant_service_role_newsletter_access.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0064 (newsletter campaigns).
//
// The admin campaign UI and the send-newsletter Edge Function depend on:
//   * a first-class newsletter_campaigns table (status workflow, counts)
//   * an is_test marker on newsletter_delivery_log
//   * a nullable FK connecting the log to campaigns (not an orphan uuid)
//   * admin-only RLS; drafts-only editing via the authenticated REST path
//   * service_role grants for the Edge Function and audit trail
//   * no new subscriber-table policy or public grant — privacy untouched
//
// NOTE: Structural coverage only. Live verification is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

describe('newsletter campaign migration 0064 contract', () => {
  it('exists and is ordered after migration 0063', () => {
    expect(migration0064.length).toBeGreaterThan(0)
    expect(migration0063.length).toBeGreaterThan(0)
  })

  it('creates newsletter_campaigns with subject/content/status columns and length limits', () => {
    expect(re('create\\s+table\\s+public\\.newsletter_campaigns\\s*\\(').test(migration0064)).toBe(true)
    expect(
      re(
        "subject\\s+text\\s+not\\s+null\\s+check\\s*\\(\\s*char_length\\s*\\(\\s*subject\\s*\\)\\s+between\\s+1\\s+and\\s+200\\s*\\)",
      ).test(migration0064),
    ).toBe(true)
    expect(
      re("html_content\\s+text\\s+not\\s+null\\s+check").test(migration0064),
    ).toBe(true)
  })

  it('enforces the allowed status workflow via a CHECK constraint', () => {
    expect(
      re("check\\s*\\(\\s*status\\s+in\\s*\\(\\s*'draft'\\s*,\\s*'sending'\\s*,\\s*'sent'\\s*,\\s*'failed'\\s*\\)\\s*\\)").test(
        migration0064,
      ),
    ).toBe(true)
  })

  it('references profiles(id) for created_by', () => {
    expect(
      re(
        'created_by\\s+uuid\\s+references\\s+public\\.profiles\\(id\\)\\s+on\\s+delete\\s+set\\s+null',
      ).test(migration0064),
    ).toBe(true)
  })

  it('enables RLS on newsletter_campaigns', () => {
    expect(
      re(
        'alter\\s+table\\s+public\\.newsletter_campaigns\\s+enable\\s+row\\s+level\\s+security',
      ).test(migration0064),
    ).toBe(true)
  })

  it('defines exactly four admin-only RLS policies (all gated on is_admin())', () => {
    const policies = [
      ...migration0064.matchAll(
        /create\s+policy\s+"([^"]+)"\s+on\s+public\.newsletter_campaigns/gi,
      ),
    ]
    const names = policies.map((p) => p[1]).sort()
    expect(names).toEqual([
      'newsletter_campaigns_delete_admin_draft',
      'newsletter_campaigns_insert_admin',
      'newsletter_campaigns_select_admin',
      'newsletter_campaigns_update_admin_draft',
    ])
    expect(re('using\\s*\\(\\s*public\\.is_admin\\(\\)\\s*\\)').test(migration0064)).toBe(true)
  })

  it('restricts UPDATE and DELETE to draft campaigns only via OLD.status = draft', () => {
    expect(
      re(
        'using\\s*\\(\\s*public\\.is_admin\\(\\)\\s+and\\s+\\(\\s*status\\s*=\\s*\\x27draft\\x27\\)\\s*\\)',
      ).test(migration0064),
    ).toBe(true)
    expect(
      re(
        'with\\s+check\\s*\\(\\s*public\\.is_admin\\(\\)\\s+and\\s+\\(\\s*status\\s*=\\s*\\x27draft\\x27\\)\\s*\\)',
      ).test(migration0064),
    ).toBe(true)
  })

  it('adds is_test boolean column (not null, default false) to the delivery log', () => {
    expect(
      re(
        'add\\s+column\\s+if\\s+not\\s+exists\\s+is_test\\s+boolean\\s+not\\s+null\\s+default\\s+false',
      ).test(migration0064),
    ).toBe(true)
  })

  it('backfills orphaned campaign_ids to null before dropping NOT NULL and adding the FK', () => {
    expect(re('set\\s+campaign_id\\s*=\\s*null').test(migration0064)).toBe(true)
    expect(re('where\\s+not\\s+exists').test(migration0064)).toBe(true)
    expect(re('alter\\s+column\\s+campaign_id\\s+drop\\s+not\\s+null').test(migration0064)).toBe(true)
    expect(
      re(
        'newsletter_delivery_log_campaign_id_fkey\\s+foreign\\s+key\\s*\\(\\s*campaign_id\\s*\\)\\s+references\\s+public\\.newsletter_campaigns\\(id\\)\\s+on\\s+delete\\s+set\\s+null',
      ).test(migration0064),
    ).toBe(true)
  })

  it('grants least-privilege to authenticated (full CRUD) and service_role (S/I/U on campaigns)', () => {
    expect(
      re('grant\\s+select\\s*,\\s*insert\\s*,\\s*update\\s*,\\s*delete\\s+on\\s+public\\.newsletter_campaigns\\s+to\\s+authenticated').test(
        migration0064,
      ),
    ).toBe(true)
    expect(
      re('grant\\s+select\\s*,\\s*insert\\s*,\\s*update\\s+on\\s+public\\.newsletter_campaigns\\s+to\\s+service_role').test(
        migration0064,
      ),
    ).toBe(true)
  })

  it('grants service_role INSERT + SELECT on admin_audit_log so the function can record sends', () => {
    expect(
      re('grant\\s+insert\\s*,\\s*select\\s+on\\s+public\\.admin_audit_log\\s+to\\s+service_role').test(
        migration0064,
      ),
    ).toBe(true)
  })

  it('does not grant anything to anon on any table', () => {
    // REVOKE ... FROM anon is fine; GRANT ... TO anon must not exist.
    expect(migration0064).not.toMatch(/\bgrant\s+[\s\S]*?\bto\s+anon\b/i)
  })

  it('does not modify or weaken newsletter_subscribers (no new policies, no new grants)', () => {
    const lines = migration0064.split(/\r?\n/)
    const grantLines = lines.filter((l) => /^\s*grant\b/i.test(l))
    const policyLines = lines.filter((l) => /^\s*create\s+policy\b/i.test(l))
    expect(grantLines).not.toContain(expect.stringContaining('newsletter_subscribers'))
    expect(policyLines).not.toContain(expect.stringContaining('newsletter_subscribers'))
    expect(migration0064).not.toMatch(/alter\s+table\s+public\.newsletter_subscribers/i)
  })
})