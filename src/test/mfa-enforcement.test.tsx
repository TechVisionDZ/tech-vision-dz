import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { deriveMfaNeeded, resolveRedirectDestination } from '../lib/auth-aal'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { RequireAdmin } from '../admin/components/RequireAdmin'
import { AccountLayout } from '../pages/account/AccountLayout'
import type { Session } from '@supabase/supabase-js'

// AccountLayout reads the caller's registration flag from `profiles`. Mock the
// client so the render stays offline and the read resolves immediately; the
// real client would wait on a network call that jsdom never completes.
vi.mock('../lib/supabase/client', () => {
  const consentStatus = {
    terms_required: '2026-10-29',
    privacy_required: '2026-12-12',
    terms_accepted: '2026-10-29',
    privacy_accepted: '2026-12-12',
    consent_current: true,
    is_admin: false,
  }
  return {
    supabase: {
      auth: {
        getUser: async () => ({ data: { user: { id: 'user-1' } }, error: null }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { registration_completed_at: '2026-01-01T00:00:00Z' },
              error: null,
            }),
          }),
        }),
      }),
      rpc: async (name: string) => {
        if (name === 'get_legal_consent_status' || name === 'accept_legal_consents') {
          return { data: consentStatus, error: null }
        }
        return { data: null, error: null }
      },
    },
  }
})

// ---------------------------------------------------------------------------
// Pure logic tests
// ---------------------------------------------------------------------------

describe('deriveMfaNeeded (AAL policy)', () => {
  it('is false when the user has no enrolled MFA (nextAal aal1)', () => {
    expect(deriveMfaNeeded('aal1', 'aal1')).toBe(false)
  })

  it('is true when the user has enrolled MFA but session is aal1', () => {
    expect(deriveMfaNeeded('aal1', 'aal2')).toBe(true)
  })

  it('is false when the session already reached aal2', () => {
    expect(deriveMfaNeeded('aal2', 'aal2')).toBe(false)
  })

  it('is false while AAL is still unknown (loading window)', () => {
    expect(deriveMfaNeeded(null, null)).toBe(false)
  })
})

describe('resolveRedirectDestination', () => {
  it('prefers a relative path from state', () => {
    expect(
      resolveRedirectDestination({ from: '/account/saved' }, new URLSearchParams(), '/account'),
    ).toBe('/account/saved')
  })

  it('falls back to query param', () => {
    expect(
      resolveRedirectDestination(null, new URLSearchParams('redirect=/admin'), '/account'),
    ).toBe('/admin')
  })

  it('rejects open-redirect vectors (external hosts and protocol-relative)', () => {
    expect(resolveRedirectDestination(null, new URLSearchParams('redirect=https://evil.com'), '/account')).toBe('/account')
    expect(resolveRedirectDestination(null, new URLSearchParams('redirect=//evil.com'), '/account')).toBe('/account')
    expect(resolveRedirectDestination({ from: '//evil.com' }, new URLSearchParams(), '/account')).toBe('/account')
  })

  it('defaults safely when nothing valid is provided', () => {
    expect(resolveRedirectDestination(null, new URLSearchParams(), '/account')).toBe('/account')
  })

  it('rejects backslash-obfuscated hosts, control characters and non-http schemes', () => {
    // Browsers read a backslash as a path separator, so `/` followed by two
    // backslashes and a host resolves to an external origin even though the
    // string starts with a single slash. Built from char codes so the escaping
    // in this file cannot hide what the payload really is.
    const BS = String.fromCharCode(92)
    const obfuscated = `/${BS}${BS}evil.com`

    // Prove the payload is genuinely cross-origin before asserting it is refused.
    expect(new URL(obfuscated, 'https://techvisiondz.com').origin).toBe(
      'https://evil.com',
    )

    const query = (value: string) =>
      new URLSearchParams(`redirect=${encodeURIComponent(value)}`)

    for (const bad of [
      obfuscated,
      `/${BS}evil.com`,
      `/${BS}/evil.com`,
      '/\tevil.com',
      `/${String.fromCharCode(0)}evil.com`,
      'javascript:alert(document.cookie)',
      'data:text/html,<script>alert(1)</script>',
      '///evil.com',
      'http://evil.com',
      '',
    ]) {
      expect(
        resolveRedirectDestination(null, query(bad), '/account'),
        `must reject ${JSON.stringify(bad)}`,
      ).toBe('/account')
    }

    expect(
      resolveRedirectDestination({ from: obfuscated }, new URLSearchParams(), '/account'),
    ).toBe('/account')
  })

  it('still accepts real internal paths, including query, hash and Arabic segments', () => {
    expect(
      resolveRedirectDestination(
        null,
        new URLSearchParams('redirect=/article/a-b/?x=1#comments'),
        '/account',
      ),
    ).toBe('/article/a-b/?x=1#comments')
    expect(
      resolveRedirectDestination(null, new URLSearchParams('redirect=/بحث'), '/account'),
    ).toBe('/بحث')
    expect(
      resolveRedirectDestination(null, new URLSearchParams('redirect=/admin/articles'), '/account'),
    ).toBe('/admin/articles')
  })
})

// ---------------------------------------------------------------------------
// Helper to seed the shared auth context for component tests
// ---------------------------------------------------------------------------

const noop = async () => ({ error: null })
async function noopSignOut() {}

function makeSession(): Session {
  return {
    access_token: 'access',
    refresh_token: 'refresh',
    expires_in: 3600,
    expires_at: 9999999999,
    token_type: 'bearer',
    user: {
      id: 'user-1',
      aud: 'authenticated',
      email: 'user@example.com',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
    },
  }
}

function makeAuthState(overrides: Partial<AuthState>): AuthState {
  return {
    loading: false,
    session: makeSession(),
    isAdmin: false,
    aal: 'aal1',
    nextAal: 'aal1',
    mfaNeeded: false,
    signIn: noop,
    signOut: noopSignOut,
    ...overrides,
  }
}

function renderWithAuth(
  ui: React.ReactNode,
  state: AuthState,
  initialEntries: string[] = ['/'],
) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthContext.Provider value={state}>{ui}</AuthContext.Provider>
    </MemoryRouter>,
  )
}

// ---------------------------------------------------------------------------
// Admin route protection (RequireAdmin)
// ---------------------------------------------------------------------------

const adminGuardRoutes = (
  <Routes>
    <Route path="/admin" element={<RequireAdmin />}>
      <Route index element={<div>ADMIN_DASHBOARD</div>} />
    </Route>
    <Route path="/admin/login" element={<div>ADMIN_LOGIN</div>} />
    <Route path="/auth/mfa" element={<div>MFA_CHALLENGE</div>} />
    <Route path="/account/security" element={<div>MFA_ENROLLMENT</div>} />
  </Routes>
)

describe('RequireAdmin (admin MFA enforcement)', () => {
  it('renders no protected content while the session is still resolving', () => {
    renderWithAuth(adminGuardRoutes, makeAuthState({ loading: true, session: null }), [
      '/admin',
    ])
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
    expect(screen.getByText(/جاري التحقق من الجلسة/)).toBeInTheDocument()
  })

  it('renders no protected content until the AAL is known', () => {
    // A session that claims admin but has not resolved its assurance level must
    // not reveal the CMS or redirect on a guess.
    renderWithAuth(
      adminGuardRoutes,
      makeAuthState({ isAdmin: true, aal: null, nextAal: null }),
      ['/admin'],
    )
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
    expect(screen.queryByText('ADMIN_LOGIN')).not.toBeInTheDocument()
    expect(screen.getByText(/جاري التحقق من الأمان/)).toBeInTheDocument()
  })

  it('sends a signed-out visitor to /admin/login', () => {
    renderWithAuth(adminGuardRoutes, makeAuthState({ session: null }), ['/admin'])
    expect(screen.getByText('ADMIN_LOGIN')).toBeInTheDocument()
  })

  it('blocks a normal user even if AAL2 (user/admin separation)', () => {
    renderWithAuth(
      adminGuardRoutes,
      makeAuthState({ isAdmin: false, aal: 'aal2', nextAal: 'aal2' }),
      ['/admin'],
    )
    expect(screen.getByText(/غير مصرح/)).toBeInTheDocument()
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
  })

  it('blocks an admin without enrolled MFA from the CMS and sends them to the MFA enrollment flow', () => {
    renderWithAuth(
      adminGuardRoutes,
      makeAuthState({ isAdmin: true, aal: 'aal1', nextAal: 'aal1' }),
      ['/admin'],
    )
    expect(screen.getByText('MFA_ENROLLMENT')).toBeInTheDocument()
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
  })

  it('never bounces an admin away from the one-time MFA enrollment route (no redirect loop)', () => {
    renderWithAuth(
      adminGuardRoutes,
      makeAuthState({ isAdmin: true, aal: 'aal1', nextAal: 'aal1' }),
      ['/account/security'],
    )
    expect(screen.getByText('MFA_ENROLLMENT')).toBeInTheDocument()
    expect(screen.queryByText('MFA_CHALLENGE')).not.toBeInTheDocument()
  })

  it('forces an enrolled admin at AAL1 to the MFA challenge (no bypass)', () => {
    renderWithAuth(
      adminGuardRoutes,
      makeAuthState({ isAdmin: true, aal: 'aal1', nextAal: 'aal2', mfaNeeded: true }),
      ['/admin'],
    )
    expect(screen.getByText('MFA_CHALLENGE')).toBeInTheDocument()
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
  })

  it('lets an enrolled admin through once the session reaches AAL2', () => {
    renderWithAuth(
      adminGuardRoutes,
      makeAuthState({ isAdmin: true, aal: 'aal2', nextAal: 'aal2' }),
      ['/admin'],
    )
    expect(screen.getByText('ADMIN_DASHBOARD')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Account route protection (AccountLayout)
// ---------------------------------------------------------------------------

const accountRoutes = (
  <Routes>
    <Route path="/account" element={<AccountLayout />}>
      <Route index element={<div>ACCOUNT_OVERVIEW</div>} />
      <Route path="saved" element={<div>ACCOUNT_SAVED</div>} />
      <Route path="security" element={<div>MFA_ENROLLMENT</div>} />
    </Route>
    <Route path="/auth/login" element={<div>LOGIN_PAGE</div>} />
    <Route path="/auth/mfa" element={<div>MFA_CHALLENGE</div>} />
  </Routes>
)

describe('AccountLayout (user route protection)', () => {
  it('sends a signed-out visitor to /auth/login', () => {
    renderWithAuth(accountRoutes, makeAuthState({ session: null }), ['/account'])
    expect(screen.getByText('LOGIN_PAGE')).toBeInTheDocument()
  })

  it('sends an enrolled user at AAL1 to the MFA challenge (direct nav cannot bypass)', () => {
    renderWithAuth(
      accountRoutes,
      makeAuthState({ aal: 'aal1', nextAal: 'aal2', mfaNeeded: true }),
      ['/account/saved'],
    )
    expect(screen.getByText('MFA_CHALLENGE')).toBeInTheDocument()
    expect(screen.queryByText('ACCOUNT_OVERVIEW')).not.toBeInTheDocument()
  })

  it('lets a session at AAL2 into the account area', async () => {
    renderWithAuth(
      accountRoutes,
      makeAuthState({ aal: 'aal2', nextAal: 'aal2' }),
      ['/account'],
    )
    // The registration flag arrives from an async profile read.
    expect(await screen.findByText('ACCOUNT_OVERVIEW')).toBeInTheDocument()
  })

  it('lets a user without enrolled MFA into the account area at AAL1', async () => {
    renderWithAuth(
      accountRoutes,
      makeAuthState({ aal: 'aal1', nextAal: 'aal1' }),
      ['/account'],
    )
    expect(await screen.findByText('ACCOUNT_OVERVIEW')).toBeInTheDocument()
  })

  it('keeps the MFA enrollment route reachable for an admin with no MFA enrolled', () => {
    renderWithAuth(
      accountRoutes,
      makeAuthState({ isAdmin: true, aal: 'aal1', nextAal: 'aal1' }),
      ['/account/security'],
    )
    expect(screen.getByText('MFA_ENROLLMENT')).toBeInTheDocument()
  })
})