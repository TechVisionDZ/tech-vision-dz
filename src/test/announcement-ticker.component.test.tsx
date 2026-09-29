/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, afterEach, beforeEach, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { AnnouncementTicker } from '../components/AnnouncementTicker'

const AR = [
  'أصبح تحميل التطبيقات والبرامج متاحًا الآن مجانًا — بسرعة وسهولة.',
  'استمتع بتجربة تصفح سلسة وبدون إعلانات مزعجة.',
  'تطبيق Android متوفر الآن — تجربة نظيفة وآمنة وخالية من البرمجيات الضارة.',
]
const EN = [
  'Free apps and software downloads are now available — quick and easy.',
  'Enjoy a smooth browsing experience with no intrusive ads.',
  'The Android app is now available — a clean and secure experience, free from malware.',
]

function currentText(suffix: '--ar' | '--en'): string {
  return document.querySelector(`.announcement__text${suffix}`)?.textContent ?? ''
}

describe('AnnouncementTicker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the first announcement in both languages', () => {
    render(<AnnouncementTicker />)
    expect(screen.getByText(AR[0])).toBeInTheDocument()
    expect(screen.getByText(EN[0])).toBeInTheDocument()
    expect(screen.queryByText(AR[1])).not.toBeInTheDocument()
  })

  it('marks the Arabic text RTL and the English text LTR', () => {
    const { container } = render(<AnnouncementTicker />)
    const arabic = container.querySelector('.announcement__text--ar')
    const english = container.querySelector('.announcement__text--en')

    expect(arabic).toHaveAttribute('lang', 'ar')
    expect(arabic).toHaveAttribute('dir', 'rtl')
    expect(english).toHaveAttribute('lang', 'en')
    expect(english).toHaveAttribute('dir', 'ltr')
  })

  it('is a silent note rather than a live region, so it never interrupts', () => {
    const { container } = render(<AnnouncementTicker />)
    const region = container.querySelector('.announcement')

    expect(region).toHaveAttribute('role', 'note')
    expect(region).not.toHaveAttribute('aria-live')
    expect(container.querySelector('[aria-live]')).toBeNull()
  })

  it('reveals the message after a short fade-in and hides it again after holding', () => {
    const { container } = render(<AnnouncementTicker />)
    const text = () => container.querySelector('.announcement__text--ar')

    expect(text()).not.toHaveClass('is-visible')

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(text()).toHaveClass('is-visible')

    act(() => {
      vi.advanceTimersByTime(8000)
    })
    expect(text()).not.toHaveClass('is-visible')
  })

  it('cycles through all three announcements and wraps around', () => {
    render(<AnnouncementTicker />)
    const arabic: string[] = []
    const english: string[] = []

    for (let step = 0; step < 30; step += 1) {
      act(() => {
        vi.advanceTimersByTime(1000)
      })
      const nextAr = currentText('--ar')
      const nextEn = currentText('--en')
      if (arabic[arabic.length - 1] !== nextAr) arabic.push(nextAr)
      if (english[english.length - 1] !== nextEn) english.push(nextEn)
    }

    expect(arabic).toEqual([AR[0], AR[1], AR[2], AR[0]])
    expect(english).toEqual([EN[0], EN[1], EN[2], EN[0]])
  })

  it('does not render a close button, dialog or alert', () => {
    const { container } = render(<AnnouncementTicker />)
    expect(container.querySelector('button')).toBeNull()
    expect(container.querySelector('[role="alert"]')).toBeNull()
    expect(container.querySelector('[role="dialog"]')).toBeNull()
  })
})

describe('AnnouncementTicker styles (src/components/components.css)', () => {
  const css = readFileSync(
    resolve(process.cwd(), 'src/components/components.css'),
    'utf8',
  )

  it('disables the animation under prefers-reduced-motion', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(block).toContain('.announcement__text')
    expect(block).toContain('transition: none')
    expect(block).toContain('transform: none')
  })

  it('reserves a fixed band height so cycling cannot shift the layout', () => {
    const start = css.indexOf('.announcement {')
    const block = css.slice(start, css.indexOf('}', start))
    expect(block).toContain('min-block-size')
    expect(block).toContain('overflow: clip')
  })

  it('animates only opacity and transform, so it never triggers layout', () => {
    const start = css.indexOf('.announcement__text {')
    const block = css.slice(start, css.indexOf('}', start))
    expect(block).toContain('opacity 0.65s ease')
    expect(block).toContain('transform 0.65s ease')
  })
})
