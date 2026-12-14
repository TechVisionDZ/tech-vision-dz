import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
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
    signInWithProvider: (...args: unknown[]) => socialMock(...args),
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

function LocationProbe() {
  const location = useLocation()
  return (
    <>
      <span data-testid="search">{location.search}</span>
      <span data-testid="hash">{location.hash}</span>
    </>
  )
}

function renderPage(entry = '/auth/login') {
  return render(
    <AuthContext.Provider value={makeState()}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route
            path="/auth/login"
            element={
              <>
                <LoginPage />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const PROVIDER_LABELS = ['Google', 'GitHub', 'X', 'VK', 'Facebook']

describe('LoginPage social login buttons', () => {
  beforeEach(() => {
    socialMock.mockReset()
    socialMock.mockResolvedValue({ error: null })
  })

  it('renders all five OAuth provider buttons and no Microsoft button', () => {
    renderPage()
    for (const label of PROVIDER_LABELS) {
      expect(
        screen.getByRole('button', {
          name: new RegExp(`المتابعة باستخدام ${label}`),
        }),
      ).toBeInTheDocument()
    }
    expect(
      screen.queryByRole('button', { name: /Microsoft/ }),
    ).not.toBeInTheDocument()
  })

  it.each([
    ['Google', 'google'],
    ['GitHub', 'github'],
    ['X', 'twitter'],
    ['VK', 'custom:vk'],
    ['Facebook', 'facebook'],
  ] as const)('starts the %s OAuth flow with provider %s', async (label, provider) => {
    renderPage()
    fireEvent.click(
      screen.getByRole('button', {
        name: new RegExp(`المتابعة باستخدام ${label}`),
      }),
    )
    await waitFor(() => expect(socialMock).toHaveBeenCalledTimes(1))
    expect(socialMock.mock.calls[0][0]).toBe(provider)
  })

  it('disables every provider button while the OAuth flow is pending', async () => {
    let resolveOAuth: ((value: { error: string | null }) => void) | undefined
    socialMock.mockImplementation(
      () =>
        new Promise<{ error: string | null }>((resolve) => {
          resolveOAuth = resolve
        }),
    )
    renderPage()
    fireEvent.click(
      screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
    )
    for (const label of PROVIDER_LABELS) {
      const button = screen.getByRole('button', {
        name: new RegExp(`(${label}|جاري التوجيه إلى ${label})`),
      })
      expect(button).toBeDisabled()
    }
    resolveOAuth?.({ error: null })
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /المتابعة باستخدام Google/ }),
      ).not.toBeDisabled(),
    )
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

  it('reports a cancelled OAuth flow from the callback query string and cleans it', async () => {
    renderPage('/auth/login?error=access_denied&error_description=User%20denied')
    expect(
      screen.getByText(/تعذر إكمال تسجيل الدخول عبر المزوّد/),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent(''))
    expect(screen.getByTestId('search').textContent).not.toContain('access_denied')
  })

  it('reports a cancelled OAuth flow from the callback fragment and cleans it', async () => {
    renderPage('/auth/login#error=access_denied&error_description=User%20denied')
    expect(
      screen.getByText(/تعذر إكمال تسجيل الدخول عبر المزوّد/),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('hash')).toHaveTextContent(''))
    expect(screen.getByTestId('hash').textContent).not.toContain('access_denied')
  })
})
