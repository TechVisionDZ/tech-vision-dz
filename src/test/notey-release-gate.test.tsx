import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { AppReleaseRedirectPage } from '../pages/AppReleaseRedirectPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { AuthContext, type AuthState } from '../lib/auth-context'
import {
  getOfficialReleaseUrl,
  NOTEY_RELEASE_APP_KEY,
} from '../lib/supabase/queries/release'
import { noteyRelease } from '../lib/notey-release'

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }))

vi.mock('../lib/supabase/client', () => ({
  supabase: { rpc: (...args: unknown[]) => rpcMock(...args) },
  isSupabaseConfigured: true,
  SUPABASE_CONFIG_ERROR: '',
}))

vi.mock('../lib/user-auth', () => ({
  loginUser: vi.fn(),
  resendConfirmationEmail: vi.fn(),
  signInWithGoogle: vi.fn(),
  signInWithPasskey: vi.fn(),
}))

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

function renderGate(state: AuthState) {
  return render(
    <AuthContext.Provider value={state}>
      <MemoryRouter initialEntries={['/go/release/notey-android']}>
        <Routes>
          <Route path="/go/release/:appKey" element={<AppReleaseRedirectPage />} />
          <Route path="/auth/register" element={<StateProbe label="REGISTER" />} />
          <Route path="/auth/login" element={<StateProbe label="LOGIN" />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function StateProbe({ label }: { label: string }) {
  const location = useLocation()
  const from =
    typeof location.state === 'object' && location.state !== null
      ? ((location.state as { from?: unknown }).from as string | undefined)
      : undefined
  return <div>{`${label}:${from ?? 'none'}`}</div>
}

afterEach(() => {
  cleanup()
  rpcMock.mockReset()
})

describe('Notey release access policy', () => {
  it('resolves the Notey key to the official v2.0.0 release without a DB call', async () => {
    expect(NOTEY_RELEASE_APP_KEY).toBe('notey-android')
    await expect(getOfficialReleaseUrl('notey-android')).resolves.toBe(
      'https://github.com/TechVisionDZ/notey/releases/tag/v2.0.0',
    )
    expect(noteyRelease.releaseUrl).toBe(
      'https://github.com/TechVisionDZ/notey/releases/tag/v2.0.0',
    )
    expect(rpcMock).not.toHaveBeenCalled()
  })

  it('sends an unauthenticated visitor to login and keeps the release destination', async () => {
    renderGate(makeState())

    expect(await screen.findByText('LOGIN:/go/release/notey-android')).toBeInTheDocument()
    expect(rpcMock).not.toHaveBeenCalled()
  })

  it('lets an authenticated visitor through the gate', async () => {
    renderGate(
      makeState({
        session: {
          access_token: 'token',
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
        },
      }),
    )

    expect(
      await screen.findByRole('heading', { name: 'جارٍ التحقق ثم التحويل…' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/LOGIN:/)).not.toBeInTheDocument()
  })

  it('keeps the release destination when the visitor opens registration', async () => {
    render(
      <AuthContext.Provider value={makeState()}>
        <MemoryRouter
          initialEntries={[
            { pathname: '/auth/login', state: { from: '/go/release/notey-android' } },
          ]}
        >
          <Routes>
            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/auth/register" element={<StateProbe label="REGISTER" />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('link', { name: 'أنشئ حساباً' }))

    expect(
      await screen.findByText('REGISTER:/go/release/notey-android'),
    ).toBeInTheDocument()
  })
})
