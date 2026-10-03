import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { LoginPage } from '../pages/auth/LoginPage'
import { resolveLoginDestination } from '../lib/auth-aal'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { passkeySignInMock } = vi.hoisted(() => ({
  passkeySignInMock: vi.fn(),
}))

vi.mock('../lib/user-auth', () => ({
  loginUser: vi.fn(),
  signInWithGoogle: vi.fn(),
  signInWithPasskey: (...args: unknown[]) => passkeySignInMock(...args),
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
    nextAal: 'aal1',
    mfaNeeded: false,
    signIn: noop,
    signOut: noopSignOut,
    ...overrides,
  }
}

type Entry = string | { pathname: string; search?: string; state?: unknown }

function renderPage(state: AuthState, initialEntries: Entry[] = ['/auth/login']) {
  return render(
    <AuthContext.Provider value={state}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/account" element={<div>ACCOUNT_OVERVIEW</div>} />
          <Route path="/admin" element={<div>ADMIN_DASHBOARD</div>} />
          <Route path="/auth/mfa" element={<div>MFA_PAGE</div>} />
          <Route path="/article/x" element={<div>ARTICLE_X</div>} />
          <Route path="/" element={<div>HOME</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('LoginPage redirects', () => {
  it('sends an authenticated admin to the admin dashboard', () => {
    renderPage(makeState({ isAdmin: true }))
    expect(screen.getByText('ADMIN_DASHBOARD')).toBeInTheDocument()
  })

  it('sends an authenticated regular user to their account', () => {
    renderPage(makeState())
    expect(screen.getByText('ACCOUNT_OVERVIEW')).toBeInTheDocument()
  })

  it('sends an authenticated admin with enrolled MFA to /admin (RequireAdmin then handles the step-up)', () => {
    renderPage(makeState({ isAdmin: true, nextAal: 'aal2', mfaNeeded: true }))
    expect(screen.getByText('ADMIN_DASHBOARD')).toBeInTheDocument()
  })

  it('honors an explicit safe from destination for a regular user', () => {
    renderPage(makeState(), [
      { pathname: '/auth/login', state: { from: '/article/x' } },
    ])
    expect(screen.getByText('ARTICLE_X')).toBeInTheDocument()
  })

  it('honors an explicit safe from destination for an admin', () => {
    renderPage(makeState({ isAdmin: true }), [
      { pathname: '/auth/login', state: { from: '/article/x' } },
    ])
    expect(screen.getByText('ARTICLE_X')).toBeInTheDocument()
  })

  it('waits for the session AAL to resolve before redirecting (no raw-session redirect)', () => {
    renderPage(makeState({ aal: null, nextAal: null, mfaNeeded: false }))
    expect(screen.getByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument()
    expect(screen.queryByText('ACCOUNT_OVERVIEW')).not.toBeInTheDocument()
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
  })

  it('leaves signed-out visitors on the login form', () => {
    renderPage(makeState({ session: null }))
    expect(screen.getByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument()
    expect(screen.queryByText('ACCOUNT_OVERVIEW')).not.toBeInTheDocument()
  })
})

describe('LoginPage Passkey sign-in', () => {
  beforeEach(() => {
    passkeySignInMock.mockReset()
  })

  it('keeps password and Google sign-in available alongside Passkeys', () => {
    renderPage(makeState({ session: null }))

    expect(
      screen.getByRole('button', { name: 'تسجيل الدخول باستخدام مفتاح المرور' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تسجيل الدخول' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
    ).toBeInTheDocument()
  })

  it('shows a pending state while the Passkey flow is in progress', async () => {
    let finishSignIn: (result: { ok: boolean; error: string | null }) => void =
      () => {}
    passkeySignInMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSignIn = resolve
        }),
    )
    renderPage(makeState({ session: null }))

    fireEvent.click(
      screen.getByRole('button', {
        name: 'تسجيل الدخول باستخدام مفتاح المرور',
      }),
    )
    expect(
      screen.getByRole('button', { name: 'جاري التحقق بمفتاح المرور...' }),
    ).toBeDisabled()
    expect(screen.getByRole('button', { name: 'تسجيل الدخول' })).toBeDisabled()

    finishSignIn({ ok: true, error: null })
    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'تسجيل الدخول باستخدام مفتاح المرور',
        }),
      ).toBeEnabled()
    })
  })

  it('shows Passkey errors and keeps existing login methods available', async () => {
    passkeySignInMock.mockResolvedValue({
      ok: false,
      error: 'لم يتم العثور على مفتاح مرور مطابق أو تم إلغاء الطلب.',
    })
    renderPage(makeState({ session: null }))

    fireEvent.click(
      screen.getByRole('button', {
        name: 'تسجيل الدخول باستخدام مفتاح المرور',
      }),
    )

    expect(
      await screen.findByText(
        'لم يتم العثور على مفتاح مرور مطابق أو تم إلغاء الطلب.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تسجيل الدخول' })).toBeEnabled()
    expect(
      screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
    ).toBeEnabled()
  })
})

describe('resolveLoginDestination', () => {
  it('routes admins to /admin', () => {
    expect(resolveLoginDestination(true)).toBe('/admin')
  })

  it('routes regular users to /account', () => {
    expect(resolveLoginDestination(false)).toBe('/account')
  })
})