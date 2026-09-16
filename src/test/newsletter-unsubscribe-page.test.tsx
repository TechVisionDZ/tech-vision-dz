import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { NewsletterUnsubscribePage } from '../pages/NewsletterUnsubscribePage'

const { unsubscribeMock } = vi.hoisted(() => ({
  unsubscribeMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries/newsletter', () => ({
  unsubscribeNewsletter: (...args: unknown[]) => unsubscribeMock(...args),
}))

function renderPage(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <NewsletterUnsubscribePage />
    </MemoryRouter>,
  )
}

describe('NewsletterUnsubscribePage', () => {
  beforeEach(() => {
    unsubscribeMock.mockReset()
  })

  it('deactivates the subscription and shows success for a pending result', async () => {
    unsubscribeMock.mockResolvedValue(true)
    renderPage('/newsletter/unsubscribe?token=abc123')
    await waitFor(() => {
      expect(unsubscribeMock).toHaveBeenCalledWith('abc123')
    })
    expect(await screen.findByText('تم إلغاء الاشتراك')).toBeInTheDocument()
  })

  it('shows an already-unsubscribed message when the RPC reports no change', async () => {
    unsubscribeMock.mockResolvedValue(false)
    renderPage('/newsletter/unsubscribe?token=abc123')
    expect(
      await screen.findByText('تم إلغاء الاشتراك مسبقاً'),
    ).toBeInTheDocument()
  })

  it('renders an invalid-link message when the token query param is missing', () => {
    unsubscribeMock.mockResolvedValue(true)
    renderPage('/newsletter/unsubscribe')
    expect(unsubscribeMock).not.toHaveBeenCalled()
    expect(screen.getByText('رابط غير صالح')).toBeInTheDocument()
  })

  it('shows an error state when the RPC request fails', async () => {
    unsubscribeMock.mockRejectedValue(new Error('network'))
    renderPage('/newsletter/unsubscribe?token=abc123')
    expect(await screen.findByText('حدث خطأ ما')).toBeInTheDocument()
  })
})