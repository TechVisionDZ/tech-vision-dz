import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SiteVisitTracker } from '../components/SiteVisitTracker'

const { recordSiteVisit } = vi.hoisted(() => ({
  recordSiteVisit: vi.fn(),
}))

vi.mock('../lib/country', () => ({
  getVisitorCountryCode: vi.fn(async () => null),
}))

vi.mock('../lib/supabase/queries/analytics', () => ({
  recordSiteVisit,
}))

afterEach(() => {
  cleanup()
  recordSiteVisit.mockReset()
})

describe('SiteVisitTracker privacy', () => {
  it('records only the pathname and never the query string', async () => {
    render(
      <MemoryRouter initialEntries={['/article/example?access_token=secret#section']}>
        <SiteVisitTracker />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(recordSiteVisit).toHaveBeenCalledWith(null, '/article/example')
    })
    expect(JSON.stringify(recordSiteVisit.mock.calls)).not.toContain('secret')
  })

  it.each(['/auth/callback?token=secret', '/account?email=secret', '/admin?key=secret'])(
    'does not record sensitive route %s',
    async (entry) => {
      render(
        <MemoryRouter initialEntries={[entry]}>
          <SiteVisitTracker />
        </MemoryRouter>,
      )

      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(recordSiteVisit).not.toHaveBeenCalled()
    },
  )
})
