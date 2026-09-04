import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LoginPage } from '../pages/auth/LoginPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { socialMock } = vi.hoisted(() => ({
  socialMock: vi.fn(),
}))

vi.mock('../lib/user-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/user-auth')>()
  return {
    ...actual,
    loginUser: async () => ({ ok: true, error: null }),
    signInWithGoogle: (...args: unknown[]) => socialMock('google', ...args),
  }
})

function makeState(overrides: Partial<AuthState> = {}): AuthState {
  return {
    loading: false,
    session: null,
    isAdmin: false,
    aal: null,
    nextAal: null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
    ...overrides,
  }
}

function renderPage() {
  return render(
    <AuthContext.Provider value={makeState()}>
      <MemoryRouter initialEntries={['/auth/login']}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('LoginPage social login buttons', () => {
  beforeEach(() => {
    socialMock.mockReset()
    socialMock.mockResolvedValue({ error: null })
  })

  it('renders a Google button and no Microsoft button', () => {
    renderPage()
    expect(
      screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Microsoft/ }),
    ).not.toBeInTheDocument()
  })

  it('starts a Google OAuth flow on click', async () => {
    socialMock.mockResolvedValue({ error: null })
    renderPage()
    fireEvent.click(
      screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
    )
    await waitFor(() => expect(socialMock).toHaveBeenCalledTimes(1))
    expect(socialMock.mock.calls[0][0]).toBe('google')
  })

  it('prevents repeated clicks while the OAuth flow is pending', async () => {
    let resolveOAuth: ((value: { error: string | null }) => void) | undefined
    socialMock.mockImplementation(
      () =>
        new Promise<{ error: string | null }>((resolve) => {
          resolveOAuth = resolve
        }),
    )
    renderPage()
    const google = screen.getByRole('button', {
      name: /المتابعة باستخدام Google/,
    })
    fireEvent.click(google)
    // The Google button is disabled while its OAuth flow is pending.
    expect(google).toBeDisabled()
    // Force the pending promise to settle so the test can finish cleanly.
    resolveOAuth?.({ error: null })
    await waitFor(() => expect(google).not.toBeDisabled())
  })

  it('shows a concise Arabic error when the OAuth provider fails', async () => {
    socialMock.mockResolvedValue({ error: 'provider disabled' })
    renderPage()
    fireEvent.click(
      screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
    )
    await waitFor(() =>
      expect(
        screen.getByText(/تعذر الاتصال بمزوّد تسجيل الدخول/),
      ).toBeInTheDocument(),
    )
  })
})
