import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { DownloadRedirectPage } from '../pages/DownloadRedirectPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { resolveSpy, recordSpy } = vi.hoisted(() => ({
  resolveSpy: vi.fn(),
  recordSpy: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  resolveDownloadLinkBySlug: resolveSpy,
  recordDownloadClick: recordSpy,
}))

const VALID_ARTICLE_ID = '7fd0aa49-27c6-4886-86d4-ad3d5587b540'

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

function makeAuthState(session: Session | null): AuthState {
  return {
    loading: false,
    session,
    isAdmin: false,
    aal: session ? 'aal1' : null,
    nextAal: session ? 'aal1' : null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
  }
}

const AUTH = makeAuthState(makeSession())
const GUEST = makeAuthState(null)

function stubLocationReplace() {
  const replace = vi.fn()
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: { href: 'http://localhost/', replace },
  })
  return replace
}

function renderRedirect(entry: string, auth: AuthState = AUTH) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/go/d/:slug" element={<DownloadRedirectPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('DownloadRedirectPage article attribution', () => {
  beforeEach(() => {
    resolveSpy.mockReset()
    recordSpy.mockReset()
    stubLocationReplace()
  })

  it('forwards a valid article id from the query param to recordDownloadClick', async () => {
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'https://dl.example/file.zip',
    })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('dl1', VALID_ARTICLE_ID)
    })
  })

  it('forwards null when the article query param is absent', async () => {
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'https://dl.example/file.zip',
    })
    renderRedirect('/go/d/my-app')
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('dl1', null)
    })
  })

  it('forwards null when the article query param is malformed', async () => {
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'https://dl.example/file.zip',
    })
    renderRedirect('/go/d/my-app?article=not-a-uuid')
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('dl1', null)
    })
  })

  it('redirects to the destination url after recording the click', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'https://dl.example/file.zip',
    })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('https://dl.example/file.zip')
    })
  })

  it('renders not-found when the slug resolves to nothing and never records a click', async () => {
    resolveSpy.mockResolvedValue(null)
    const { container } = renderRedirect(`/go/d/missing?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(recordSpy).not.toHaveBeenCalled()
    })
    expect(container.querySelector('.empty-state')).toBeNull()
  })

  it('refuses to navigate to a non-http(s) destination (stored-XSS guard)', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'javascript:alert(1)',
    })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('my-app')
    })
    expect(replace).not.toHaveBeenCalled()
  })
})

describe('DownloadRedirectPage public access (no login required)', () => {
  beforeEach(() => {
    resolveSpy.mockReset()
    recordSpy.mockReset()
    stubLocationReplace()
  })

  it('keeps the existing download flow intact for an authenticated user', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'https://dl.example/file.zip',
    })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`, AUTH)
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('https://dl.example/file.zip')
    })
  })

  it('lets an unauthenticated visitor download: resolve, click and redirect', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'https://dl.example/file.zip',
    })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`, GUEST)

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('https://dl.example/file.zip')
    })
    expect(resolveSpy).toHaveBeenCalledWith('my-app')
    expect(recordSpy).toHaveBeenCalledWith('dl1', VALID_ARTICLE_ID)
  })

  it('resolves a direct /go/d/:slug visit for a signed-out visitor', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'https://dl.example/file.zip',
    })
    renderRedirect('/go/d/my-app', GUEST)

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('https://dl.example/file.zip')
    })
    expect(recordSpy).toHaveBeenCalledWith('dl1', null)
  })

  it('never asks a visitor to sign in to download', async () => {
    renderRedirect('/go/d/my-app', GUEST)
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('my-app')
    })
    expect(screen.queryByText(/لازم تسجل الدخول/)).not.toBeInTheDocument()
  })

  it('still refuses a non-http(s) destination for a guest (stored-XSS guard)', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'dl1',
      destinationUrl: 'javascript:alert(1)',
    })
    renderRedirect('/go/d/my-app', GUEST)
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('my-app')
    })
    expect(replace).not.toHaveBeenCalled()
  })
})
