import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { EmbedBlock } from '../components/EmbedBlock'
import { ArticleView } from '../components/ArticleView'
import { AuthContext, type AuthState } from '../lib/auth-context'
import { parseEmbedUrl, serializeEmbedLine } from '../lib/embeds/parse'
import { buildEmbedRender } from '../lib/embeds/render'
import type { Article } from '../types'

const NO_AUTH: AuthState = {
  loading: false,
  session: null,
  isAdmin: false,
  aal: null,
  nextAal: 'aal1',
  mfaNeeded: false,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
}

function youtubeEmbed() {
  const embed = parseEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  if (!embed) {
    throw new Error('expected a valid YouTube embed')
  }
  return embed
}

function xEmbed() {
  const embed = parseEmbedUrl(
    'https://x.com/techvisiondz/status/1234567890123456789',
  )
  if (!embed) {
    throw new Error('expected a valid X embed')
  }
  return embed
}

function makeArticle(
  content: string[],
  overrides: Partial<Article> = {},
): Article {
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
    content,
    featured: false,
    ...overrides,
  }
}

function renderView(article: Article) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={NO_AUTH}>
        <ArticleView article={article} />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('buildEmbedRender', () => {
  it('builds the official YouTube embed frame', () => {
    expect(buildEmbedRender(youtubeEmbed()).frameSrc).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    )
  })

  it('builds the Facebook post plugin frame', () => {
    const embed = parseEmbedUrl(
      'https://www.facebook.com/techvisiondz/posts/123456789',
    )!
    expect(buildEmbedRender(embed).frameSrc).toBe(
      'https://www.facebook.com/plugins/post.php?href=' +
        encodeURIComponent(embed.url) +
        '&show_text=true',
    )
  })

  it('builds the Facebook video plugin frame for reels', () => {
    const embed = parseEmbedUrl(
      'https://www.facebook.com/techvisiondz/reel/123456789',
    )!
    expect(buildEmbedRender(embed).frameSrc).toContain(
      'plugins/video.php?href=',
    )
  })

  it('builds the X embed frame from the status id', () => {
    const embed = parseEmbedUrl(
      'https://x.com/techvisiondz/status/1234567890123456789',
    )!
    expect(buildEmbedRender(embed).frameSrc).toBe(
      'https://platform.twitter.com/embed/Tweet.html?id=1234567890123456789&dnt=true&lang=ar',
    )
  })

  it('builds the Instagram post embed frame', () => {
    const embed = parseEmbedUrl('https://www.instagram.com/p/AbCdEfGhIjK/')!
    expect(buildEmbedRender(embed).frameSrc).toBe(
      'https://www.instagram.com/p/AbCdEfGhIjK/embed/captioned/',
    )
  })

  it('builds the Instagram reel embed frame', () => {
    const embed = parseEmbedUrl('https://www.instagram.com/reel/AbCdEfGhIjK/')!
    expect(buildEmbedRender(embed).frameSrc).toBe(
      'https://www.instagram.com/reel/AbCdEfGhIjK/embed/',
    )
  })

  it('builds the TikTok embed frame', () => {
    const embed = parseEmbedUrl(
      'https://www.tiktok.com/@techvisiondz/video/7123456789012345678',
    )!
    expect(buildEmbedRender(embed).frameSrc).toBe(
      'https://www.tiktok.com/embed/v2/7123456789012345678',
    )
  })
})

describe('EmbedBlock', () => {
  it('starts with a lightweight placeholder and loads on request', () => {
    render(<EmbedBlock embed={youtubeEmbed()} />)
    expect(
      screen.getByRole('button', { name: 'تحميل المحتوى المضمّن' }),
    ).toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'تحميل المحتوى المضمّن' }))
    const frame = document.querySelector('iframe')
    expect(frame).not.toBeNull()
    expect(frame?.getAttribute('src')).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    )
    expect(frame?.getAttribute('title')).toContain('يوتيوب')
  })

  it('shows the fallback with the original link when the frame never loads', () => {
    vi.useFakeTimers()
    render(<EmbedBlock embed={youtubeEmbed()} />)
    fireEvent.click(screen.getByRole('button', { name: 'تحميل المحتوى المضمّن' }))

    const frame = document.querySelector('iframe')
    expect(frame).not.toBeNull()

    act(() => {
      vi.advanceTimersByTime(20000)
    })

    expect(screen.getByText('تعذّر تحميل المحتوى المضمّن.')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'افتح المنشور الأصلي' })
    expect(link.getAttribute('href')).toBe(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    )
    expect(link.getAttribute('target')).toBe('_blank')
    act(() => {
      vi.useRealTimers()
    })
  })

  it('keeps X embeds in an unknown loading state after iframe load', () => {
    vi.useFakeTimers()
    render(<EmbedBlock embed={xEmbed()} />)
    fireEvent.click(screen.getByRole('button', { name: 'تحميل المحتوى المضمّن' }))

    const frame = document.querySelector('iframe')
    expect(frame).not.toBeNull()
    expect(frame?.getAttribute('src')).toBe(
      'https://platform.twitter.com/embed/Tweet.html?id=1234567890123456789&dnt=true&lang=ar',
    )

    fireEvent.load(frame!)
    expect(
      screen.queryByText('تعذّر تحميل المحتوى المضمّن.'),
    ).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).not.toBeNull()

    act(() => {
      vi.advanceTimersByTime(20000)
    })

    expect(screen.getByText('تعذّر تحميل المحتوى المضمّن.')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'افتح المنشور الأصلي' })
    expect(link.getAttribute('href')).toBe(
      'https://x.com/techvisiondz/status/1234567890123456789',
    )
    expect(link.getAttribute('target')).toBe('_blank')
    act(() => {
      vi.useRealTimers()
    })
  })

  it('marks other platforms as ok on load without showing the fallback', () => {
    vi.useFakeTimers()
    render(<EmbedBlock embed={youtubeEmbed()} />)
    fireEvent.click(screen.getByRole('button', { name: 'تحميل المحتوى المضمّن' }))
    fireEvent.load(document.querySelector('iframe')!)

    act(() => {
      vi.advanceTimersByTime(30000)
    })

    expect(
      screen.queryByText('تعذّر تحميل المحتوى المضمّن.'),
    ).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).not.toBeNull()
    act(() => {
      vi.useRealTimers()
    })
  })
})

describe('ArticleView embed integration', () => {
  it('renders a valid embed marker as an embed block instead of a paragraph', () => {
    const marker = serializeEmbedLine(youtubeEmbed())
    renderView(makeArticle(['فقرة أولى', marker, 'فقرة أخيرة']))

    expect(screen.getByText('فقرة أولى')).toBeInTheDocument()
    expect(screen.getByText('فقرة أخيرة')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'تحميل المحتوى المضمّن' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(marker)).not.toBeInTheDocument()
  })

  it('renders an invalid embed marker as plain escaped text', () => {
    const fakeMarker =
      '{"type":"embed","platform":"youtube","url":"http://youtu.be/dQw4w9WgXcQ","embedId":"dQw4w9WgXcQ"}'
    renderView(makeArticle(['فقرة أولى', fakeMarker]))

    expect(screen.getByText(fakeMarker)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'تحميل المحتوى المضمّن' }),
    ).not.toBeInTheDocument()
  })
})