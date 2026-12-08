import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DownloadRedirectPage } from '../pages/DownloadRedirectPage'

const { resolveSpy, recordSpy, recordProductSpy, countrySpy } = vi.hoisted(() => ({
  resolveSpy: vi.fn(),
  recordSpy: vi.fn(),
  recordProductSpy: vi.fn(),
  countrySpy: vi.fn(async () => null),
}))

vi.mock('../lib/supabase/queries', () => ({
  resolveDownloadLinkBySlug: resolveSpy,
  recordDownloadClick: recordSpy,
  recordProductDownloadEvent: recordProductSpy,
}))
vi.mock('../lib/country', () => ({ getVisitorCountryCode: countrySpy }))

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
        <Route path="/go/d/:slug" element={<DownloadRedirectPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('DownloadRedirectPage article attribution', () => {
  beforeEach(() => {
    resolveSpy.mockReset()
    recordSpy.mockReset()
    recordProductSpy.mockReset()
    countrySpy.mockClear()
    stubLocationReplace()
  })

  it('forwards a valid article id from the query param to recordDownloadClick', async () => {
    resolveSpy.mockResolvedValue({ linkId: 'dl1', destinationUrl: 'https://dl.example/file.zip' })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('dl1', VALID_ARTICLE_ID)
    })
  })

  it('forwards null when the article query param is absent', async () => {
    resolveSpy.mockResolvedValue({ linkId: 'dl1', destinationUrl: 'https://dl.example/file.zip' })
    renderRedirect('/go/d/my-app')
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('dl1', null)
    })
  })

  it('forwards null when the article query param is malformed', async () => {
    resolveSpy.mockResolvedValue({ linkId: 'dl1', destinationUrl: 'https://dl.example/file.zip' })
    renderRedirect('/go/d/my-app?article=not-a-uuid')
    await waitFor(() => {
      expect(recordSpy).toHaveBeenCalledWith('dl1', null)
    })
  })

  it('redirects to the destination url after recording the click', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({ linkId: 'dl1', destinationUrl: 'https://dl.example/file.zip' })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('https://dl.example/file.zip')
    })
  })

  it('renders not-found when the slug resolves to nothing and never records a click', async () => {
    resolveSpy.mockResolvedValue(null)
    renderRedirect(`/go/d/missing?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalled()
    })
    expect(recordSpy).not.toHaveBeenCalled()
  })

  it('refuses to navigate to a non-http(s) destination (stored-XSS guard)', async () => {
    const replace = stubLocationReplace()
    resolveSpy.mockResolvedValue({ linkId: 'dl1', destinationUrl: 'javascript:alert(1)' })
    renderRedirect(`/go/d/my-app?article=${VALID_ARTICLE_ID}`)
    await waitFor(() => {
      expect(resolveSpy).toHaveBeenCalledWith('my-app')
    })
    expect(replace).not.toHaveBeenCalled()
  })
})
