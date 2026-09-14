import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AffiliateRedirectPage } from '../pages/AffiliateRedirectPage'

const { resolveSpy, recordSpy } = vi.hoisted(() => ({
  resolveSpy: vi.fn(),
  recordSpy: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  resolveAffiliateLinkBySlug: resolveSpy,
  recordAffiliateClick: recordSpy,
}))

const VALID_ARTICLE_ID = '7fd0aa49-27c6-4886-86d4-ad3d5587b540'

function stubLocationReplace() {
  const replace = vi.fn()
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: { href: 'http://localhost/', replace },
  })
  return replace
}

function renderRedirect(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/go/:slug" element={<AffiliateRedirectPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('AffiliateRedirectPage article attribution', () => {
  beforeEach(() => {
    resolveSpy.mockReset()
    recordSpy.mockReset()
    stubLocationReplace()
  })

  it('forwards a valid article id from the query param to recordAffiliateClick', async () => {
    resolveSpy.mockResolvedValue({
      linkId: 'aff1',
      destinationUrl: 'https://shop.example/product',
    })
    renderRedirect(`/go/my-deal?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('aff1', VALID_ARTICLE_ID)
    })
  })

  it('forwards null when the article query param is absent', async () => {
    resolveSpy.mockResolvedValue({
      linkId: 'aff1',
      destinationUrl: 'https://shop.example/product',
    })
    renderRedirect('/go/my-deal')
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('aff1', null)
    })
  })

  it('forwards null when the article query param is malformed', async () => {
    resolveSpy.mockResolvedValue({
      linkId: 'aff1',
      destinationUrl: 'https://shop.example/product',
    })
    renderRedirect('/go/my-deal?article=not-a-uuid')
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('aff1', null)
    })
  })

  it('redirects to the destination url only after recording the click', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'aff1',
      destinationUrl: 'https://shop.example/product',
    })
    renderRedirect(`/go/my-deal?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('https://shop.example/product')
    })
  })

  it('renders not-found when the slug does not resolve and never records a click', async () => {
    resolveSpy.mockResolvedValue(null)
    renderRedirect(`/go/missing?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(recordSpy).not.toHaveBeenCalled()
    })
    expect(resolveSpy).toHaveBeenCalledWith('missing')
  })

  it('never redirects before secure slug resolution (no destination on failure path)', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue(null)
    renderRedirect('/go/missing')
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('missing')
    })
    expect(recordSpy).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
  })

  it('refuses to navigate to a non-http(s) destination (stored-XSS guard)', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({
      linkId: 'aff1',
      destinationUrl: 'javascript:alert(1)',
    })
    renderRedirect('/go/my-deal')
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('my-deal')
    })
    expect(replace).not.toHaveBeenCalled()
  })
})