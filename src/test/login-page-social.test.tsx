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
    signInWithMicrosoft: (...args: unknown[]) => socialMock('azure', ...args),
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

  it('renders a Google and a Microsoft button', () => {
    renderPage()
    expect(
      screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /المتابعة باستخدام Microsoft/ }),
    ).toBeInTheDocument()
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

  it('starts a Microsoft OAuth flow on click', async () => {
    socialMock.mockResolvedValue({ error: null })
    renderPage()
    fireEvent.click(
      screen.getByRole('button', { name: /المتابعة باستخدام Microsoft/ }),
    )
    await waitFor(() => expect(socialMock).toHaveBeenCalledTimes(1))
    expect(socialMock.mock.calls[0][0]).toBe('azure')
  })

  it('prevents repeated clicks while an OAuth flow is pending', async () => {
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
    // Both social buttons are disabled while a flow is pending.
    expect(google).toBeDisabled()
    expect(
      screen.getByRole('button', { name: /المتابعة باستخدام Microsoft/ }),
    ).toBeDisabled()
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
