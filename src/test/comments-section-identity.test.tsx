import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import type { Session } from '@supabase/supabase-js'
import { CommentsSection } from '../components/CommentsSection'
import { AuthContext, type AuthState } from '../lib/auth-context'

// ---------------------------------------------------------------------------
// Behavioral test for the public identity mechanism the application actually
// uses: CommentsSection resolves a commenter's display name by querying the
// `public_profile_identity` relation (supabase.from('public_profile_identity')
// in src/components/CommentsSection.tsx). We mock the Supabase client's
// `from()` so this unit verifies the component contract without a live DB.
//
// Live verification (anonymous HTTP 200 + resolved names via PostgREST) still
// requires migration 0051 applied to a real Supabase project; see the
// 0051 migration and the README of this suite.
// ---------------------------------------------------------------------------

const MOCK_NAMES: Record<string, string> = {
  'author-1': 'أحمد بن علي',
  'author-2': 'سارة',
}

function makeData(table: string): Promise<{ data: unknown; error: null }> {
  if (table === 'comments') {
    return Promise.resolve({
      data: [
        { id: 'c1', body: 'ممتاز', status: 'approved', created_at: '2026-01-01T00:00:00Z', author_id: 'author-1' },
        { id: 'c2', body: 'رائع', status: 'approved', created_at: '2026-01-02T00:00:00Z', author_id: 'author-2' },
      ],
      error: null,
    })
  }
  if (table === 'public_profile_identity') {
    return Promise.resolve({
      data: Object.entries(MOCK_NAMES).map(([id, display_name]) => ({ id, display_name })),
      error: null,
    })
  }
  return Promise.resolve({ data: null, error: null })
}

function chainFrom(table: string) {
  const chain: Record<string, unknown> = {}
  chain.select = () => chain
  chain.in = () => chain
  chain.eq = () => chain
  chain.order = () => chain
  chain.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
    makeData(table).then(resolve, reject)
  return chain
}

vi.mock('../lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  getSupabaseClient: () => ({ from: (t: string) => chainFrom(t) }),
  supabase: { from: (t: string) => chainFrom(t) },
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

function makeAuthState(): AuthState {
  return {
    loading: false,
    session: makeSession(),
    isAdmin: false,
    aal: 'aal1',
    nextAal: 'aal1',
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
  }
}

describe('CommentsSection public identity resolution', () => {
  beforeEach(() => vi.clearAllMocks())

  it('resolves and renders commenter display names through public_profile_identity', async () => {
    render(
      <AuthContext.Provider value={makeAuthState()}>
        <CommentsSection articleId="article-1" />
      </AuthContext.Provider>,
    )

    await waitFor(() => {
      expect(screen.getByText('أحمد بن علي')).toBeInTheDocument()
      expect(screen.getByText('سارة')).toBeInTheDocument()
    })
  })
})
