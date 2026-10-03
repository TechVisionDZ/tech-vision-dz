import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { AccountSecurityPage } from '../pages/account/AccountSecurityPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const {
  getUserMfaEnabledMock,
  getMfaFactorsMock,
  enrollMfaTotpMock,
  verifyMfaChallengeMock,
  unenrollMfaMock,
  updatePasswordMock,
  getUserPasskeysMock,
  registerUserPasskeyMock,
  renameUserPasskeyMock,
  deleteUserPasskeyMock,
} = vi.hoisted(() => ({
  getUserMfaEnabledMock: vi.fn(),
  getMfaFactorsMock: vi.fn(),
  enrollMfaTotpMock: vi.fn(),
  verifyMfaChallengeMock: vi.fn(),
  unenrollMfaMock: vi.fn(),
  updatePasswordMock: vi.fn(),
  getUserPasskeysMock: vi.fn(),
  registerUserPasskeyMock: vi.fn(),
  renameUserPasskeyMock: vi.fn(),
  deleteUserPasskeyMock: vi.fn(),
}))

vi.mock('../lib/user-auth', () => ({
  getUserMfaEnabled: (...args: unknown[]) => getUserMfaEnabledMock(...args),
  getMfaFactors: (...args: unknown[]) => getMfaFactorsMock(...args),
  enrollMfaTotp: (...args: unknown[]) => enrollMfaTotpMock(...args),
  verifyMfaChallenge: (...args: unknown[]) =>
    verifyMfaChallengeMock(...args),
  unenrollMfa: (...args: unknown[]) => unenrollMfaMock(...args),
  updatePassword: (...args: unknown[]) => updatePasswordMock(...args),
  getUserPasskeys: (...args: unknown[]) => getUserPasskeysMock(...args),
  registerUserPasskey: (...args: unknown[]) =>
    registerUserPasskeyMock(...args),
  renameUserPasskey: (...args: unknown[]) =>
    renameUserPasskeyMock(...args),
  deleteUserPasskey: (...args: unknown[]) =>
    deleteUserPasskeyMock(...args),
}))

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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
      email: 'admin@example.com',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
    },
  }
}

function makeAuthState(overrides: Partial<AuthState> = {}): AuthState {
  return {
    loading: false,
    session: makeSession(),
    isAdmin: true,
    aal: 'aal1',
    nextAal: 'aal1',
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
    ...overrides,
  }
}

interface Entry {
  pathname: string
  state?: Record<string, unknown>
}

function renderPage(entry: Entry, authOverrides: Partial<AuthState> = {}) {
  return render(
    <AuthContext.Provider value={makeAuthState(authOverrides)}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/account/security" element={<AccountSecurityPage />} />
          <Route path="/admin" element={<div>ADMIN_DASHBOARD</div>} />
          <Route path="/auth/mfa" element={<div>MFA_CHALLENGE</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('AccountSecurityPage — forced MFA enrollment', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUserMfaEnabledMock.mockResolvedValue(false)
    getMfaFactorsMock.mockResolvedValue([])
    unenrollMfaMock.mockResolvedValue({ ok: true, error: null })
    updatePasswordMock.mockResolvedValue({ ok: true, error: null })
    getUserPasskeysMock.mockResolvedValue({ passkeys: [], error: null })
    registerUserPasskeyMock.mockResolvedValue({
      ok: true,
      message: 'تمت إضافة مفتاح المرور.',
      error: null,
    })
    renameUserPasskeyMock.mockResolvedValue({ ok: true, error: null })
    deleteUserPasskeyMock.mockResolvedValue({ ok: true, error: null })
  })

  it('adds a passkey using the optional friendly name', async () => {
    renderPage({ pathname: '/account/security' })

    const addButton = screen.getByRole('button', { name: 'إضافة مفتاح مرور' })
    await waitFor(() => expect(addButton).toBeEnabled())
    fireEvent.change(
      screen.getByLabelText('اسم مفتاح المرور (اختياري)'),
      { target: { value: 'الحاسوب الشخصي' } },
    )
    fireEvent.click(addButton)

    await waitFor(() => {
      expect(registerUserPasskeyMock).toHaveBeenCalledWith('الحاسوب الشخصي')
      expect(screen.getByText('تمت إضافة مفتاح المرور.')).toBeInTheDocument()
    })
  })

  it('requires an explicit confirmation before deleting a passkey', async () => {
    const passkey = {
      id: 'passkey-1',
      friendlyName: 'الحاسوب الشخصي',
      createdAt: '2026-01-01T00:00:00Z',
      lastUsedAt: null,
    }
    getUserPasskeysMock.mockResolvedValue({ passkeys: [passkey], error: null })

    renderPage({ pathname: '/account/security' })

    fireEvent.click(
      await screen.findByRole('button', { name: 'إزالة مفتاح المرور' }),
    )
    expect(deleteUserPasskeyMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الإزالة' }))

    await waitFor(() => {
      expect(deleteUserPasskeyMock).toHaveBeenCalledWith('passkey-1')
      expect(screen.getByText('تمت إزالة مفتاح المرور.')).toBeInTheDocument()
    })
  })

  it('explains that MFA enrollment is required when the admin is sent from the admin area', () => {
    renderPage({
      pathname: '/account/security',
      state: { from: '/admin', mfaRequired: true },
    })
    expect(
      screen.getByText(
        'تفعيل المصادقة الثنائية (MFA) مطلوب للوصول إلى لوحة الإدارة.',
      ),
    ).toBeInTheDocument()
  })

  it('does not show the admin-enrollment notice on a normal account visit', () => {
    renderPage({ pathname: '/account/security' })
    expect(
      screen.queryByText(/مطلوب للوصول إلى لوحة الإدارة/),
    ).not.toBeInTheDocument()
  })

  it('returns a forced admin to the admin area after successful MFA enrollment', async () => {
    enrollMfaTotpMock.mockResolvedValue({
      qrCode: 'data:image/png;base64,AAAA',
      secret: 'SECRETKEY',
      factorId: 'factor-1',
      error: null,
    })
    verifyMfaChallengeMock.mockResolvedValue({ ok: true, error: null })

    renderPage({
      pathname: '/account/security',
      state: { from: '/admin', mfaRequired: true },
    })

    const enrollBtn = await screen.findByRole('button', {
      name: 'تفعيل المصادقة الثنائية',
    })
    fireEvent.click(enrollBtn)
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'تأكيد التفعيل' }),
      ).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText('رمز التحقق'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد التفعيل' }))

    await waitFor(() => {
      expect(screen.getByText('ADMIN_DASHBOARD')).toBeInTheDocument()
    })
  })

  it('does not redirect after a normal (non-forced) enrollment', async () => {
    enrollMfaTotpMock.mockResolvedValue({
      qrCode: 'data:image/png;base64,AAAA',
      secret: 'SECRETKEY',
      factorId: 'factor-1',
      error: null,
    })
    verifyMfaChallengeMock.mockResolvedValue({ ok: true, error: null })

    renderPage({ pathname: '/account/security' })

    const enrollBtn = await screen.findByRole('button', {
      name: 'تفعيل المصادقة الثنائية',
    })
    fireEvent.click(enrollBtn)
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'تأكيد التفعيل' }),
      ).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText('رمز التحقق'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد التفعيل' }))

    await waitFor(() => {
      expect(screen.getByText('تم تفعيل المصادقة الثنائية.')).toBeInTheDocument()
    })
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
  })

  it('does not navigate when enrollment verification fails', async () => {
    enrollMfaTotpMock.mockResolvedValue({
      qrCode: 'data:image/png;base64,AAAA',
      secret: 'SECRETKEY',
      factorId: 'factor-1',
      error: null,
    })
    verifyMfaChallengeMock.mockResolvedValue({ ok: false, error: 'رمز غير صحيح' })

    renderPage({
      pathname: '/account/security',
      state: { from: '/admin', mfaRequired: true },
    })

    const enrollBtn = await screen.findByRole('button', {
      name: 'تفعيل المصادقة الثنائية',
    })
    fireEvent.click(enrollBtn)
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'تأكيد التفعيل' }),
      ).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText('رمز التحقق'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد التفعيل' }))

    await waitFor(() => {
      expect(screen.getByText('رمز غير صحيح')).toBeInTheDocument()
    })
    expect(screen.queryByText('ADMIN_DASHBOARD')).not.toBeInTheDocument()
  })
})
