import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { MfaChallengePage } from '../pages/auth/MfaChallengePage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { verifyLoginMfaCodeMock } = vi.hoisted(() => ({
  verifyLoginMfaCodeMock: vi.fn(),
}))

vi.mock('../lib/user-auth', () => ({
  verifyLoginMfaCode: (...args: unknown[]) => verifyLoginMfaCodeMock(...args),
}))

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

const noop = async () => ({ error: null })
async function noopSignOut() {}

function makeState(overrides: Partial<AuthState> = {}): AuthState {
  return {
    loading: false,
    session: makeSession(),
    isAdmin: false,
    aal: 'aal1',
    nextAal: 'aal2',
    mfaNeeded: true,
    signIn: noop,
    signOut: noopSignOut,
    ...overrides,
  }
}

function renderPage(state: AuthState, initialEntries: string[] = ['/auth/mfa']) {
  return render(
    <AuthContext.Provider value={state}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/auth/mfa" element={<MfaChallengePage />} />
          <Route path="/account" element={<div>ACCOUNT_OVERVIEW</div>} />
          <Route path="/account/saved" element={<div>ACCOUNT_SAVED</div>} />
          <Route path="/" element={<div>HOME</div>} />
          <Route path="/auth/login" element={<div>LOGIN_PAGE</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('MfaChallengePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    verifyLoginMfaCodeMock.mockReset()
  })

  it('shows the TOTP form while an MFA session is required', () => {
    renderPage(makeState())
    expect(screen.getByText('التحقق بخطوتين')).toBeInTheDocument()
    expect(screen.getByText('رمز التحقق (6 أرقام)')).toBeInTheDocument()
  })

  it('rejects a malformed code without calling Supabase', () => {
    renderPage(makeState())
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '123' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الرمز' }))
    expect(verifyLoginMfaCodeMock).not.toHaveBeenCalled()
    expect(screen.getByText('أدخل رمز التحقق المكوّن من 6 أرقام.')).toBeInTheDocument()
  })

  it('shows an error on an invalid code', async () => {
    verifyLoginMfaCodeMock.mockResolvedValue({
      ok: false,
      error: 'Invalid TOTP code entered',
    })
    renderPage(makeState())
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الرمز' }))
    await waitFor(() => {
      // Provider errors are surfaced to Arabic readers, not raw English.
      expect(screen.getByText('رمز التحقق غير صحيح.')).toBeInTheDocument()
    })
  })

  it('redirects to the destination after successful MFA verification', async () => {
    verifyLoginMfaCodeMock.mockResolvedValue({ ok: true, error: null })
    renderPage(makeState(), ['/auth/mfa?redirect=/account/saved'])
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الرمز' }))
    await waitFor(() => {
      expect(screen.getByText('ACCOUNT_SAVED')).toBeInTheDocument()
    })
  })

  it('shows a loading state while AAL is still resolving', () => {
    renderPage(makeState({ aal: null, nextAal: null, mfaNeeded: false }))
    expect(screen.getByText('جاري التحقق من الأمان...')).toBeInTheDocument()
    expect(screen.queryByText('تأكيد الرمز')).not.toBeInTheDocument()
  })

  it('sends a signed-out visitor to the login page', () => {
    renderPage(makeState({ session: null }))
    expect(screen.getByText('LOGIN_PAGE')).toBeInTheDocument()
  })
})