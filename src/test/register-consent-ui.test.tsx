import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { AuthContext, type AuthState } from '../lib/auth-context'

vi.mock('../lib/user-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/user-auth')>()
  return {
    ...actual,
    signInWithProvider: async () => ({ error: null }),
  }
})

function renderPage() {
  const state: AuthState = {
    loading: false,
    session: null,
    isAdmin: false,
    aal: null,
    nextAal: null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
  }
  return render(
    <AuthContext.Provider value={state}>
      <MemoryRouter initialEntries={['/auth/register']}>
        <Routes>
          <Route path="/auth/register" element={<RegisterPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('registration legal consent', () => {
  it('shows a required unchecked consent box with Terms and Privacy links', () => {
    renderPage()
    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).not.toBeChecked()
    expect(checkbox).toBeRequired()
    expect(screen.getByRole('link', { name: 'شروط الخدمة' })).toHaveAttribute(
      'href',
      '/terms',
    )
    expect(screen.getByRole('link', { name: 'سياسة الخصوصية' })).toHaveAttribute(
      'href',
      '/privacy-policy',
    )
    expect(screen.getByText(/لا يمكن إنشاء الحساب دون الموافقة عليهما/)).toBeInTheDocument()
  })

  it('keeps all OAuth providers blocked until consent is given', () => {
    renderPage()
    for (const label of ['Google', 'GitHub', 'X', 'VK', 'Facebook']) {
      expect(screen.getByRole('button', { name: label })).toBeDisabled()
    }
    expect(screen.getByText(/تسجيل الدخول الاجتماعي أيضاً/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox'))
    for (const label of ['Google', 'GitHub', 'X', 'VK', 'Facebook']) {
      expect(screen.getByRole('button', { name: label })).toBeEnabled()
    }
  })
})
