import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

const { socialMock } = vi.hoisted(() => ({
  socialMock: vi.fn(),
}))

vi.mock('../lib/user-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/user-auth')>()
  return {
    ...actual,
    signInWithProvider: (...args: unknown[]) => socialMock(...args),
  }
})

function makeState(): AuthState {
  return {
    loading: false,
    session: null,
    isAdmin: false,
    aal: null,
    nextAal: null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
  }
}

function renderPage() {
  return render(
    <AuthContext.Provider value={makeState()}>
      <MemoryRouter initialEntries={['/auth/register']}>
        <Routes>
          <Route path="/auth/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('RegisterPage social login buttons', () => {
  beforeEach(() => {
    socialMock.mockReset()
    socialMock.mockResolvedValue({ error: null })
  })

  it('offers the same five OAuth providers as the login page', () => {
    renderPage()
    for (const label of ['Google', 'GitHub', 'X', 'VK', 'Facebook']) {
      expect(
        screen.getByRole('button', {
          name: label,
        }),
      ).toBeInTheDocument()
    }
  })

  it('starts an OAuth flow only after legal consent is checked', async () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'GitHub' })).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByRole('button', { name: 'GitHub' })).toBeEnabled()
    fireEvent.click(
      screen.getByRole('button', { name: 'GitHub' }),
    )
    await waitFor(() => expect(socialMock).toHaveBeenCalledTimes(1))
    expect(socialMock.mock.calls[0][0]).toBe('github')
  })

  it('keeps the email registration form intact alongside OAuth', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'إنشاء الحساب' })).toBeEnabled()
    expect(screen.getByLabelText('البريد الإلكتروني')).toBeInTheDocument()
    expect(screen.getByLabelText('الدولة')).toBeInTheDocument()
  })
})
