import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ForgotPage } from '../pages/auth/ForgotPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { resetMock } = vi.hoisted(() => ({ resetMock: vi.fn() }))

vi.mock('../lib/user-auth', () => ({
  requestPasswordReset: (...args: unknown[]) => resetMock(...args),
}))

vi.mock('../lib/user-auth-utils', () => ({
  validateResetRequest: ({ email }: { email: string }) =>
    /.+@.+\..+/.test(email)
      ? { ok: true, error: null }
      : { ok: false, error: 'أدخل بريداً إلكترونياً صالحاً.' },
}))

const SIGNED_OUT: AuthState = {
  loading: false,
  session: null,
  isAdmin: false,
  aal: null,
  nextAal: null,
  mfaNeeded: false,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
}

function renderPage() {
  return render(
    <AuthContext.Provider value={SIGNED_OUT}>
      <MemoryRouter initialEntries={['/auth/forgot']}>
        <ForgotPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('ForgotPage', () => {
  beforeEach(() => {
    resetMock.mockReset()
  })

  it('does not reveal whether an address exists', async () => {
    resetMock.mockResolvedValue({ ok: false, error: 'User not found' })
    renderPage()

    fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), {
      target: { value: 'nobody@example.com' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'إرسال رابط الاستعادة' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'تم إرسال رابط الاستعادة' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('لا يوجد حساب بهذا البريد الإلكتروني.')).toBeNull()
  })

  it('keeps the login and retry links on the success screen', async () => {
    resetMock.mockResolvedValue({ ok: true, error: null })
    renderPage()

    fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), {
      target: { value: 'user@example.com' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'إرسال رابط الاستعادة' }),
    )

    expect(
      await screen.findByRole('link', { name: 'العودة لتسجيل الدخول' }),
    ).toHaveAttribute('href', '/auth/login')
    expect(
      screen.getByRole('link', { name: 'إرسال رابط جديد' }),
    ).toHaveAttribute('href', '/auth/forgot')
  })
})
