import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SocialFollow } from '../components/SocialFollow'
import { Footer } from '../components/Footer'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { FALLBACK_SETTINGS, SiteContext } from '../lib/site'
import type { PublicSocialLink } from '../lib/supabase/types'
import type { Article } from '../types'

vi.mock('../lib/supabase/queries', () => ({
  resolveAffiliateLinkById: vi.fn().mockResolvedValue(null),
}))

const LINKS: PublicSocialLink[] = [
  { id: '1', platform: 'facebook', url: 'https://www.facebook.com/techvisiondz', sort_order: 1 },
  { id: '2', platform: 'instagram', url: 'https://www.instagram.com/techvisiondz', sort_order: 2 },
  { id: '3', platform: 'youtube', url: 'https://www.youtube.com/@techvisiondz', sort_order: 3 },
  { id: '4', platform: 'tiktok', url: 'https://www.tiktok.com/@techvisiondz', sort_order: 4 },
  { id: '5', platform: 'telegram', url: 'https://t.me/techvisiondz', sort_order: 5 },
  { id: '6', platform: 'x', url: 'https://x.com/techvisiondz', sort_order: 6 },
  { id: '7', platform: 'threads', url: 'https://www.threads.net/@techvisiondz', sort_order: 7 },
  { id: '8', platform: 'snapchat', url: 'https://www.snapchat.com/add/techvisiondz', sort_order: 8 },
  { id: '9', platform: 'reddit', url: 'https://www.reddit.com/user/techvisiondz', sort_order: 9 },
  { id: '10', platform: 'vk', url: 'https://vk.com/techvisiondz', sort_order: 10 },
  { id: '11', platform: 'okru', url: 'https://ok.ru/techvisiondz', sort_order: 11 },
  { id: '12', platform: 'weibo', url: 'https://weibo.com/techvisiondz', sort_order: 12 },
  { id: '13', platform: 'rednote', url: 'https://www.xiaohongshu.com/user/techvisiondz', sort_order: 13 },
  { id: '14', platform: 'imo', url: 'https://imo.im/techvisiondz', sort_order: 14 },
  { id: '15', platform: 'bluesky', url: 'https://bsky.app/profile/techvisiondz.bsky.social', sort_order: 15 },
  { id: '16', platform: 'linktree', url: 'https://linktr.ee/techvisiondz', sort_order: 16 },
]

function renderFollow(links = LINKS) {
  return render(
    <SiteContext.Provider
      value={{
        settings: FALLBACK_SETTINGS,
        socialLinks: links,
        categories: [],
        loading: false,
      }}
    >
      <SocialFollow language="ar" />
    </SiteContext.Provider>,
  )
}

function makeAuthState(): AuthState {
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

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'a1',
    slug: 'test-article',
    title: 'عنوان المقال',
    excerpt: 'ملخص',
    coverImage: 'https://example.com/cover.jpg',
    category: { slug: 'tech', name: 'تقنية', description: '' },
    author: { slug: 'author', name: 'كاتب', role: '', bio: '' },
    publishedAt: '2026-01-01T00:00:00Z',
    tags: [],
    readingTimeMinutes: 3,
    content: ['فقرة أولى'],
    featured: false,
    ...overrides,
  }
}

function renderFooter(links = LINKS) {
  return render(
    <SiteContext.Provider
      value={{
        settings: FALLBACK_SETTINGS,
        socialLinks: links,
        categories: [],
        loading: false,
      }}
    >
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    </SiteContext.Provider>,
  )
}

function renderArticle(links = LINKS, language: 'ar' | 'en' = 'ar') {
  return render(
    <SiteContext.Provider
      value={{
        settings: FALLBACK_SETTINGS,
        socialLinks: links,
        categories: [],
        loading: false,
      }}
    >
      <MemoryRouter>
        <AuthContext.Provider value={makeAuthState()}>
          <ArticleView article={makeArticle()} language={language} />
        </AuthContext.Provider>
      </MemoryRouter>
    </SiteContext.Provider>,
  )
}

describe('social follow button and modal', () => {
  it('renders nothing when the CMS has no active social links', () => {
    const { container } = renderFollow([])
    expect(container.querySelector('.social-follow__trigger')).toBeNull()
  })

  it('opens the accounts modal from the follow button', () => {
    renderFollow()
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /تابع Tech Vision DZ/ }))

    const dialog = screen.getByRole('dialog', { name: 'تابع Tech Vision DZ' })
    expect(dialog).toBeInTheDocument()
  })

  it('lists every configured platform with its official link', () => {
    renderFollow()
    fireEvent.click(screen.getByRole('button', { name: /تابع Tech Vision DZ/ }))

    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.social-follow__link'),
    )
    expect(links).toHaveLength(LINKS.length)
    for (const [index, link] of links.entries()) {
      expect(link.getAttribute('href')).toBe(LINKS[index].url)
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    }
    expect(screen.getByText('تيليغرام')).toBeInTheDocument()
  })

  it('closes with Escape and with the close button', () => {
    renderFollow()
    fireEvent.click(screen.getByRole('button', { name: /تابع Tech Vision DZ/ }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /تابع Tech Vision DZ/ }))
    fireEvent.click(screen.getByRole('button', { name: 'إغلاق' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does not put the follow button in the footer', () => {
    const { container } = renderFooter()
    expect(container.querySelector('.social-follow__trigger')).toBeNull()
    expect(screen.queryByRole('button', { name: /تابع Tech Vision DZ/ })).toBeNull()
  })

  it('keeps the footer social icons exactly as configured', () => {
    const { container } = renderFooter()
    const icons = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('.footer__social-link'),
    )
    expect(icons).toHaveLength(LINKS.length)
    for (const [index, icon] of icons.entries()) {
      expect(icon.getAttribute('href')).toBe(LINKS[index].url)
      expect(icon.getAttribute('target')).toBe('_blank')
      expect(icon.getAttribute('rel')).toBe('noopener noreferrer')
    }
  })

  it('renders the follow section at the end of an article, after sharing', () => {
    const { container } = renderArticle()
    const share = container.querySelector('.article-share')
    const follow = container.querySelector('.article-follow')
    expect(follow).not.toBeNull()
    expect(follow?.querySelector('.social-follow__trigger')).not.toBeNull()
    expect(
      share!.compareDocumentPosition(follow!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('opens the full account list from the article follow section', () => {
    renderArticle()
    fireEvent.click(screen.getByRole('button', { name: /تابع Tech Vision DZ/ }))
    expect(document.querySelectorAll('.social-follow__link')).toHaveLength(
      LINKS.length,
    )
  })

  it('labels the article follow section in the article language', () => {
    renderArticle(LINKS, 'en')
    expect(
      screen.getByRole('button', { name: 'Follow Tech Vision DZ' }),
    ).toBeInTheDocument()
  })

  it('omits the article follow section when no accounts are configured', () => {
    const { container } = renderArticle([])
    expect(container.querySelector('.article-follow')).toBeNull()
    expect(container.querySelector('.social-follow__trigger')).toBeNull()
  })

  it('lays the modal out in the direction of the article language', () => {
    renderArticle(LINKS, 'en')
    fireEvent.click(
      screen.getByRole('button', { name: 'Follow Tech Vision DZ' }),
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog.getAttribute('dir')).toBe('ltr')
    expect(dialog.getAttribute('lang')).toBe('en')
  })

  it('localizes the trigger label for each supported language', () => {
    const labels: [string, string][] = [
      ['en', 'Follow Tech Vision DZ'],
      ['fr', 'Suivez Tech Vision DZ'],
      ['ru', 'Подписывайтесь на Tech Vision DZ'],
    ]
    for (const [language, label] of labels) {
      const { unmount } = render(
        <SiteContext.Provider
          value={{
            settings: FALLBACK_SETTINGS,
            socialLinks: LINKS,
            categories: [],
            loading: false,
          }}
        >
          <SocialFollow language={language as 'en'} />
        </SiteContext.Provider>,
      )
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
      unmount()
    }
  })
})
