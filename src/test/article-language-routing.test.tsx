import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ArticlePage } from '../pages/ArticlePage'

const { bySlugMock } = vi.hoisted(() => ({
  bySlugMock: vi.fn(),
}))

vi.mock('../lib/supabase/queries', () => ({
  getPublishedArticleBySlug: bySlugMock,
  getArticleTranslationAlternates: vi.fn().mockResolvedValue([]),
}))

function renderArticle(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/article/:slug" element={<ArticlePage />} />
        <Route path="/:lang/article/:slug" element={<ArticlePage />} />
        <Route path="/404" element={<div>not found</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ArticlePage language routing', () => {
  beforeEach(() => {
    bySlugMock.mockReset()
    bySlugMock.mockResolvedValue(null)
  })

  it('resolves the default /article/:slug route against the default language (arq)', async () => {
    renderArticle('/article/my-article')
    await waitFor(() => {
      expect(bySlugMock).toHaveBeenCalledWith('my-article', 'arq')
    })
    expect(bySlugMock).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['/ar/article/maqala-bil-fusha', 'ar'],
    ['/en/article/hello-world', 'en'],
    ['/fr/article/bonjour-monde', 'fr'],
    ['/ru/article/privet-mir', 'ru'],
  ])('resolves %s against the %s language code', async (path, code) => {
    const slug = path.split('/')[3]
    renderArticle(path)
    await waitFor(() => {
      expect(bySlugMock).toHaveBeenCalledWith(slug, code)
    })
  })

  it('never queries an unsupported language for an unknown :lang prefix', async () => {
    renderArticle('/xx/article/my-article')
    await waitFor(() => {
      expect(bySlugMock).toHaveBeenCalledWith('my-article', 'arq')
    })
    for (const call of bySlugMock.mock.calls) {
      expect(call[1]).not.toBe('xx')
    }
  })

  it('falls back to the source language query when a requested translation is missing', async () => {
    renderArticle('/en/article/hello-world')
    await waitFor(() => {
      expect(bySlugMock).toHaveBeenCalledWith('hello-world', 'en')
    })
    await waitFor(() => {
      expect(bySlugMock).toHaveBeenCalledWith('hello-world', 'arq')
    })
  })
})