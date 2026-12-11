import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { sourceCategories, technologySources } from '../data/technologySources'
import { SourcesPage } from '../pages/SourcesPage'
import { FALLBACK_SETTINGS, SiteContext } from '../lib/site'

function renderSourcesPage() {
  return render(
    <MemoryRouter initialEntries={['/sources']}>
      <SiteContext.Provider
        value={{
          settings: FALLBACK_SETTINGS,
          socialLinks: [],
          categories: [],
          loading: false,
        }}
      >
        <Routes>
          <Route path="/sources" element={<SourcesPage />} />
        </Routes>
      </SiteContext.Provider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('dir')
})

describe('SourcesPage', () => {
  it('renders at /sources with Arabic metadata and RTL direction', () => {
    renderSourcesPage()

    expect(
      screen.getByRole('heading', { level: 1, name: 'مصادرنا التقنية' }),
    ).toBeInTheDocument()
    expect(document.title).toBe('مصادرنا التقنية | TECH VISION DZ')
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute('content'),
    ).toContain('أخبار التكنولوجيا والهواتف الذكية')
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toMatch(/\/sources$/)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('lists all sources under their corresponding categories', () => {
    renderSourcesPage()

    expect(sourceCategories).toHaveLength(4)
    expect(technologySources).toHaveLength(28)

    for (const category of sourceCategories) {
      const section = screen.getByRole('region', { name: category.title })
      const expectedSources = technologySources.filter(
        (source) => source.categoryId === category.id,
      )
      expect(within(section).getAllByRole('link')).toHaveLength(
        expectedSources.length,
      )
      for (const source of expectedSources) {
        expect(within(section).getByRole('link', { name: new RegExp(source.name) }))
          .toHaveAttribute('href', source.url)
      }
    }
  })

  it('includes the requested sources without duplicate entries', () => {
    const requestedUrls = [
      'https://www.frandroid.com/',
      'https://ximitime.com/',
      'https://www.huaweicentral.com/',
      'https://www.comss.ru/',
      'https://tunecom.ru/',
      'https://www.androidupdatetracker.com/',
      'https://aqweeb.com/',
      'https://www.saudiandroid.net/',
      'https://wccftech.com/',
      'https://hothardware.com/',
      'https://aitnews.com/',
      'https://www.tech-mag.net/',
      'https://www.macrumors.com/',
      'https://9to5mac.com/',
    ]
    const sourceUrls = technologySources.map((source) => source.url)
    const sourceNames = technologySources.map((source) => source.name)

    expect(new Set(sourceUrls).size).toBe(sourceUrls.length)
    expect(new Set(sourceNames).size).toBe(sourceNames.length)
    for (const url of requestedUrls) {
      expect(sourceUrls).toContain(url)
    }
  })

  it('uses valid HTTPS source URLs and secure external-link attributes', () => {
    renderSourcesPage()

    for (const source of technologySources) {
      expect(new URL(source.url).protocol).toBe('https:')
    }

    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.sources-card__link'),
    )
    expect(links).toHaveLength(technologySources.length)
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveAccessibleName(/يفتح الموقع في نافذة جديدة/)
    }
  })

  it('uses local logos where verified and a generic fallback otherwise', () => {
    renderSourcesPage()

    const sourceLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.sources-card__link'),
    )
    for (const source of technologySources) {
      const sourceLink = sourceLinks.find((link) =>
        link.getAttribute('href') === source.url,
      )
      expect(sourceLink).toBeDefined()

      const image = sourceLink!.querySelector('img')
      if (source.logoPath) {
        expect(source.logoPath).toMatch(/^\/images\/sources\/[^/]+$/)
        expect(existsSync(resolve(process.cwd(), 'public', source.logoPath.slice(1))))
          .toBe(true)
        expect(image).toHaveAttribute('src', source.logoPath)
      } else {
        expect(image).toBeNull()
      }
      expect(
        sourceLink!.querySelector('.sources-card__fallback'),
      ).toBeInTheDocument()
      if (source.name === 'VideoCardz') {
        expect(image).toHaveAttribute(
          'src',
          '/images/sources/videocardz.png',
        )
        expect(
          sourceLink!.querySelector('.sources-card__icon'),
        ).toHaveClass('sources-card__icon--dark')
      }
      if (source.name === 'Wccftech') {
        expect(image).toHaveAttribute(
          'src',
          '/images/sources/wccftech.png',
        )
        expect(
          sourceLink!.querySelector('.sources-card__icon'),
        ).toHaveClass('sources-card__icon--light')
      }
    }

    const image = sourceLinks[0].querySelector('img')
    expect(image).not.toBeNull()
    fireEvent.error(image!)
    expect(image).toHaveProperty('hidden', true)
    expect(
      sourceLinks[0].querySelector('.sources-card__fallback'),
    ).toBeInTheDocument()
  })
})
