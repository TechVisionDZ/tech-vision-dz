import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Session } from '@supabase/supabase-js'
import { AdminMessagesPage } from '../admin/pages/AdminMessagesPage'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { AdminContactMessage } from '../admin/lib/adminQueries'

const { getListMock, setStatusMock, deleteMock, auditMock } = vi.hoisted(() => ({
  getListMock: vi.fn(),
  setStatusMock: vi.fn(),
  deleteMock: vi.fn(),
  auditMock: vi.fn(),
}))

vi.mock('../admin/lib/adminQueries', () => ({
  getContactMessages: getListMock,
  setContactMessageStatus: setStatusMock,
  deleteContactMessage: deleteMock,
  writeAdminAuditLog: auditMock,
}))

function makeSession(): Session {
  return {
    access_token: 'access',
    refresh_token: 'refresh',
    expires_in: 3600,
    expires_at: 9999999999,
    token_type: 'bearer',
    user: {
      id: 'admin-1',
      aud: 'authenticated',
      email: 'admin@example.com',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
    },
  }
}

const AUTH: AuthState = {
  loading: false,
  session: makeSession(),
  isAdmin: true,
  aal: 'aal2',
  nextAal: 'aal2',
  mfaNeeded: false,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
}

function message(overrides: Partial<AdminContactMessage> = {}): AdminContactMessage {
  return {
    id: 'msg-1',
    name: 'أحمد',
    email: 'ahmed@example.com',
    subject: 'موضوع الرسالة',
    message: 'نص الرسالة',
    status: 'new',
    created_at: '2026-09-01T00:00:00Z',
    updated_at: '2026-09-01T00:00:00Z',
    ...overrides,
  }
}

function renderPage(entries: AdminContactMessage[]) {
  getListMock.mockResolvedValue(entries)
  setStatusMock.mockResolvedValue(undefined)
  deleteMock.mockResolvedValue(undefined)
  auditMock.mockResolvedValue(undefined)
  return render(
    <AuthContext.Provider value={AUTH}>
      <AdminMessagesPage />
    </AuthContext.Provider>,
  )
}

describe('AdminMessagesPage archive/delete confirmation', () => {
  beforeEach(() => {
    getListMock.mockReset()
    setStatusMock.mockReset()
    deleteMock.mockReset()
    auditMock.mockReset()
  })

  it('archives a NEW message after confirmation without deleting it', async () => {
    renderPage([message()])
    expect(await screen.findByText('أحمد')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'أرشفة' }))
    expect(
      screen.getByText('هل أنت متأكد من أرشفة هذه الرسالة؟'),
    ).toBeInTheDocument()
    expect(deleteMock).not.toHaveBeenCalled()
    expect(setStatusMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الأرشفة' }))
    await waitFor(() => {
      expect(setStatusMock).toHaveBeenCalledWith('msg-1', 'archived')
    })
    expect(deleteMock).not.toHaveBeenCalled()
    expect(auditMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'set_contact_message_status',
        row_id: 'msg-1',
        new_value: { status: 'archived' },
      }),
    )
  })

  it('never deletes the row during the archive-new flow', async () => {
    renderPage([message()])
    await screen.findByText('أحمد')

    fireEvent.click(screen.getByRole('button', { name: 'أرشفة' }))
    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الأرشفة' }))
    await waitFor(() => {
      expect(setStatusMock).toHaveBeenCalledWith('msg-1', 'archived')
    })
    expect(deleteMock).not.toHaveBeenCalled()
  })

  it('archives a READ message directly without confirmation', async () => {
    renderPage([message({ status: 'read' })])
    await screen.findByText('أحمد')

    fireEvent.click(screen.getByRole('button', { name: 'أرشفة' }))
    await waitFor(() => {
      expect(setStatusMock).toHaveBeenCalledWith('msg-1', 'archived')
    })
    expect(
      screen.queryByText('هل أنت متأكد من أرشفة هذه الرسالة؟'),
    ).not.toBeInTheDocument()
    expect(deleteMock).not.toHaveBeenCalled()
  })

  it('deletes a message after confirmation without setting status', async () => {
    renderPage([message()])
    await screen.findByText('أحمد')

    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    expect(screen.getByText('هل أنت متأكد من حذف هذه الرسالة؟')).toBeInTheDocument()
    expect(setStatusMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'تأكيد الحذف' }))
    await waitFor(() => {
      expect(deleteMock).toHaveBeenCalledWith('msg-1')
    })
    expect(setStatusMock).not.toHaveBeenCalled()
    expect(auditMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'delete_contact_message',
        row_id: 'msg-1',
      }),
    )
  })

  it('restores an ARCHIVED message to read without confirmation', async () => {
    renderPage([message({ status: 'archived' })])
    await screen.findByText('أحمد')

    fireEvent.click(screen.getByRole('button', { name: 'وضع كمقروءة' }))
    await waitFor(() => {
      expect(setStatusMock).toHaveBeenCalledWith('msg-1', 'read')
    })
    expect(deleteMock).not.toHaveBeenCalled()
  })

  it('cancel clears the pending confirmation without any mutation', async () => {
    renderPage([message()])
    await screen.findByText('أحمد')

    fireEvent.click(screen.getByRole('button', { name: 'أرشفة' }))
    expect(
      screen.getByText('هل أنت متأكد من أرشفة هذه الرسالة؟'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'إلغاء' }))
    expect(
      screen.queryByText('هل أنت متأكد من أرشفة هذه الرسالة؟'),
    ).not.toBeInTheDocument()
    expect(setStatusMock).not.toHaveBeenCalled()
    expect(deleteMock).not.toHaveBeenCalled()
  })

  it('uses distinct confirmation wording for archive vs delete', async () => {
    renderPage([message()])
    await screen.findByText('أحمد')

    fireEvent.click(screen.getByRole('button', { name: 'أرشفة' }))
    expect(
      screen.getByText('هل أنت متأكد من أرشفة هذه الرسالة؟'),
    ).toBeInTheDocument()
    expect(screen.queryByText('هل أنت متأكد من حذف هذه الرسالة؟')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'إلغاء' }))
    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    expect(screen.getByText('هل أنت متأكد من حذف هذه الرسالة؟')).toBeInTheDocument()
    expect(
      screen.queryByText('هل أنت متأكد من أرشفة هذه الرسالة؟'),
    ).not.toBeInTheDocument()
  })
})