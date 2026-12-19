import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { AccountLayout } from '../pages/account/AccountLayout'
import { stashPendingOAuthConsent } from '../lib/registration-pending'

const { rpcState, rpcCalls } = vi.hoisted(() => ({
  rpcState: {
    status: {
      terms_required: '2026-10-29',
      privacy_required: '2026-12-12',
      terms_accepted: '2026-10-29',
      privacy_accepted: '2026-12-12',
      consent_current: true,
      is_admin: false,
    } as Record<string, unknown>,
    error: null as { message: string } | null,
    acceptError: null as { message: string } | null,
  },
  rpcCalls: [] as string[],
}))

vi.mock('../lib/supabase/client', () => ({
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
      rpcCalls.push(name)
      if (name === 'get_legal_consent_status') {
        return { data: rpcState.status, error: rpcState.error }
      }
      if (name === 'accept_legal_consents') {
        if (!rpcState.acceptError) {
          rpcState.status = {
            ...rpcState.status,
            terms_accepted: rpcState.status.terms_required,
            privacy_accepted: rpcState.status.privacy_required,
            consent_current: true,
          }
        }
        return {
          data: rpcState.status,
          error: rpcState.acceptError,
        }
      }
      if (name === 'request_account_deletion') {
        return {
          data: {
            account_status: 'pending_deletion',
            deletion_requested_at: '2026-12-18T00:00:00Z',
            deletion_scheduled_for: '2027-01-02T00:00:00Z',
          },
          error: null,
        }
      }
      return { data: null, error: null }
    },
  },
}))

function makeSession(): Session {
  return {
    access_token: 'token',
    token_type: 'bearer',
    expires_at: 9_999_999_999,
    refresh_token: 'refresh',
    user: {
      id: 'user-1',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'user@example.com',
      app_metadata: {},
      user_metadata: {},
      created_at: '2026-01-01T00:00:00Z',
    },
  } as Session
}

function makeAuthState(overrides: Partial<AuthState> = {}): AuthState {
  return {
    loading: false,
    session: makeSession(),
    isAdmin: false,
    aal: 'aal2',
    nextAal: 'aal2',
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
    ...overrides,
  }
}

function renderAccount(state: AuthState = makeAuthState()) {
  return render(
    <AuthContext.Provider value={state}>
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<div>ACCOUNT_CONTENT</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('account legal consent gate', () => {
  beforeEach(() => {
    rpcCalls.length = 0
    rpcState.error = null
    rpcState.acceptError = null
    rpcState.status = {
      terms_required: '2026-10-29',
      privacy_required: '2026-12-12',
      terms_accepted: '2026-10-29',
      privacy_accepted: '2026-12-12',
      consent_current: true,
      is_admin: false,
    }
  })

  it('lets a user with current consent into the account area', async () => {
    renderAccount()
    expect(await screen.findByText('ACCOUNT_CONTENT')).toBeInTheDocument()
    expect(rpcCalls).toContain('get_legal_consent_status')
  })

  it('exempts admins entirely from consent checks and the consent screen', async () => {
    renderAccount(makeAuthState({ isAdmin: true }))
    expect(await screen.findByText('ACCOUNT_CONTENT')).toBeInTheDocument()
    expect(rpcCalls).not.toContain('get_legal_consent_status')
    expect(screen.queryByText(/أوافق وأرغب/)).not.toBeInTheDocument()
  })

  it('shows a non-dismissible consent screen with both documents on stale consent', async () => {
    rpcState.status = {
      ...rpcState.status,
      terms_accepted: '2020-01-01',
      consent_current: false,
    }
    renderAccount()
    expect(
      await screen.findByText('I agree and want to continue using my account.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('I do not agree. I want to delete my account.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /شروط الخدمة/ })).toHaveAttribute(
      'href',
      '/terms',
    )
    expect(screen.getByRole('link', { name: /سياسة الخصوصية/ })).toHaveAttribute(
      'href',
      '/privacy-policy',
    )
    expect(screen.queryByText('ACCOUNT_CONTENT')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /تخطي|لاحقاً|skip|later/i })).not.toBeInTheDocument()
  })

  it('fails closed when the consent status RPC errors', async () => {
    rpcState.error = { message: 'status unavailable' }
    renderAccount()
    expect(await screen.findByRole('alert')).toHaveTextContent('status unavailable')
    expect(screen.queryByText('ACCOUNT_CONTENT')).not.toBeInTheDocument()
  })

  it('records acceptance before allowing account access', async () => {
    rpcState.status = {
      ...rpcState.status,
      terms_accepted: null,
      consent_current: false,
    }
    renderAccount()
    const acceptButton = await screen.findByRole('button', {
      name: /أوافق وأرغب في مواصلة استخدام حسابي/,
    })
    fireEvent.click(acceptButton)
    expect(await screen.findByText('ACCOUNT_CONTENT')).toBeInTheDocument()
    expect(rpcCalls).toContain('accept_legal_consents')
  })

  it('completes OAuth registration consent before checking the account gate', async () => {
    rpcState.status = {
      ...rpcState.status,
      terms_accepted: null,
      privacy_accepted: null,
      consent_current: false,
    }
    stashPendingOAuthConsent()
    renderAccount()
    expect(await screen.findByText('ACCOUNT_CONTENT')).toBeInTheDocument()
    expect(rpcCalls).toContain('accept_legal_consents')
  })

  it('requires confirmation before requesting account deletion', async () => {
    rpcState.status = {
      ...rpcState.status,
      privacy_accepted: null,
      consent_current: false,
    }
    renderAccount()
    const rejectButton = await screen.findByRole('button', {
      name: /لا أوافق\. أريد حذف حسابي/,
    })
    fireEvent.click(rejectButton)
    expect(rpcCalls).not.toContain('request_account_deletion')
    fireEvent.click(
      screen.getByRole('button', { name: 'تأكيد طلب الحذف' }),
    )
    await waitFor(() => expect(rpcCalls).toContain('request_account_deletion'))
    expect(await screen.findByRole('status')).toHaveTextContent('15 يوماً')
  })
})
