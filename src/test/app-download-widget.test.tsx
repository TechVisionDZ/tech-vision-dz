import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, cleanup, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppDownloadWidget } from '../components/AppDownloadWidget'
import { appRelease } from '../lib/app-release'

const DISMISS_KEY = 'tvdz_app_dl_dismissed'
const CTA_LABEL = 'حمّل APK'
const DISMISS_LABEL = 'إغلاق إشعار تحميل التطبيق'

function renderWidget(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <AppDownloadWidget />
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('AppDownloadWidget (floating APK download widget)', () => {
  it('renders on a public route with the current release data', () => {
    renderWidget('/')
    expect(screen.getByText(`الإصدار ${appRelease.version}`)).toBeTruthy()
    const cta = screen.getByRole('link', { name: CTA_LABEL })
    expect(cta.getAttribute('href')).toBe(appRelease.downloadUrl)
    expect(cta.getAttribute('href')).not.toContain('/go/d/')
  })

  it('does not render on /app', () => {
    renderWidget('/app')
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()
  })

  it('does not render on /Noor', () => {
    renderWidget('/Noor')
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()
  })

  it('dismisses persistently and stores the dismissal key', () => {
    renderWidget('/')
    fireEvent.click(screen.getByRole('button', { name: DISMISS_LABEL }))
    expect(window.localStorage.getItem(DISMISS_KEY)).toBe('1')
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()
  })

  it('does not render when previously dismissed', () => {
    window.localStorage.setItem(DISMISS_KEY, '1')
    renderWidget('/')
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()
  })

  it('still works when localStorage throws', () => {
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('storage denied')
      })
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('storage denied')
      })

    expect(() => renderWidget('/')).not.toThrow()
    expect(screen.getByRole('link', { name: CTA_LABEL })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: DISMISS_LABEL }))
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()

    getItem.mockRestore()
    setItem.mockRestore()
  })

  it('provides an accessible dismissal control', () => {
    renderWidget('/')
    expect(screen.getByRole('button', { name: DISMISS_LABEL })).toBeTruthy()
  })
})

// On a desktop viewport the fixed overlay would cover the homepage featured
// card at rest, so it stays hidden until the first screen has been scrolled
// past. Phone and tablet layouts are untouched.
function stubViewport(isDesktop: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isDesktop,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

function setScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', { value, configurable: true })
}

describe('AppDownloadWidget desktop reveal', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setScrollY(0)
    cleanup()
    window.localStorage.clear()
  })

  it('stays hidden at the top of a desktop viewport', () => {
    stubViewport(true)
    setScrollY(0)
    renderWidget('/')
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()
  })

  it('appears on a desktop viewport after the page is scrolled', () => {
    stubViewport(true)
    setScrollY(0)
    renderWidget('/')
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()

    setScrollY(600)
    fireEvent.scroll(window)

    expect(screen.getByRole('link', { name: CTA_LABEL })).toBeTruthy()
  })

  it('renders immediately on phone and tablet widths', () => {
    stubViewport(false)
    setScrollY(0)
    renderWidget('/')
    expect(screen.getByRole('link', { name: CTA_LABEL })).toBeTruthy()
  })

  it('re-evaluates when the viewport is resized', () => {
    const state = { desktop: true }
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() {
        return state.desktop
      },
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }))
    setScrollY(0)
    renderWidget('/')
    expect(screen.queryByRole('link', { name: CTA_LABEL })).toBeNull()

    state.desktop = false
    fireEvent(window, new Event('resize'))

    expect(screen.getByRole('link', { name: CTA_LABEL })).toBeTruthy()
  })
})