import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import type { Article } from '../types'

vi.mock('../lib/supabase/queries', () => ({
  resolveAffiliateLinkById: vi.fn().mockResolvedValue(null),
}))

const AUTH: AuthState = {
  loading: false,
  session: null,
  isAdmin: false,
  aal: null,
  nextAal: null,
  mfaNeeded: false,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
}

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    slug: 'media-article',
    title: 'مقال عن الصور',
    excerpt: 'ملخص',
    coverImage: 'https://example.com/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content: ['فقرة'],
    gallery: ['https://example.com/portrait.jpg'],
    ...overrides,
  }
}

function renderView(article: Article = makeArticle()) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={AUTH}>
        <ArticleView article={article} language="ar" />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('article image viewer', () => {
  it('offers a zoom control on the cover without hiding the image', () => {
    const { container } = renderView()
    const frame = container.querySelector('.article__cover-frame')
    expect(frame?.querySelector('img.article__cover')).not.toBeNull()
    const zoom = frame?.querySelector('button.article__media-zoom')
    expect(zoom?.getAttribute('aria-label')).toBe('تكبير الصورة')
  })

  it('opens gallery images in a dialog and closes on Escape', () => {
    const { container } = renderView()
    const thumb = container.querySelector<HTMLButtonElement>(
      '.article__gallery-item',
    )
    expect(thumb).not.toBeNull()

    fireEvent.click(thumb!)
    const dialog = screen.getByRole('dialog', { name: 'عرض الصورة' })
    const image = dialog.querySelector<HTMLImageElement>('.image-lightbox__img')
    expect(image?.getAttribute('src')).toBe('https://example.com/portrait.jpg')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes the viewer from its close button', () => {
    const { container } = renderView()
    fireEvent.click(container.querySelector<HTMLButtonElement>('.article__gallery-item')!)
    fireEvent.click(screen.getByRole('button', { name: 'إغلاق الصورة' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('falls back to a local placeholder when a gallery image fails', () => {
    const { container } = renderView()
    const image = container.querySelector<HTMLImageElement>('.article__gallery-img')
    fireEvent.error(image!)
    expect(image!.src.startsWith('data:image/svg+xml')).toBe(true)
  })
})
