import { useEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { RouterA11y } from '../components/RouterA11y'

function Page({ title }: { title: string }) {
  useEffect(() => {
    document.title = title
  }, [title])
  return <h1>{title}</h1>
}

function BackButton() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(-1)}>
      back
    </button>
  )
}

function renderHarness(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <RouterA11y />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route
            path="/"
            element={<Page title="الرئيسية | TECH VISION DZ" />}
          />
          <Route path="/next" element={<Page title="التالي | TECH VISION DZ" />} />
        </Routes>
        <Link to="/next">go</Link>
        <BackButton />
      </main>
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('route announcements', () => {
  it('does not announce the initial page load', async () => {
    renderHarness()
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(screen.getByRole('status')).toHaveTextContent('')
  })

  it('announces a push navigation and focuses the main landmark', async () => {
    renderHarness()
    fireEvent.click(screen.getByRole('link', { name: 'go' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('التالي | TECH VISION DZ'),
    )
    expect(document.activeElement).toBe(document.getElementById('main'))
  })

  it('announces the destination again on back navigation', async () => {
    renderHarness()
    fireEvent.click(screen.getByRole('link', { name: 'go' }))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('التالي | TECH VISION DZ'),
    )

    fireEvent.click(screen.getByRole('button', { name: 'back' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'الرئيسية | TECH VISION DZ',
      ),
    )
  })

  it('exposes the announcement as a polite, atomic live region', () => {
    renderHarness()
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveAttribute('aria-atomic', 'true')
    expect(status).toHaveClass('sr-only')
  })
})

describe('scroll behaviour', () => {
  it('takes over scroll restoration and resets to the top on a new navigation', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    // jsdom does not implement scrollRestoration; provide it so the hook's
    // feature detection takes the same branch a browser would.
    Object.defineProperty(window.history, 'scrollRestoration', {
      value: 'auto',
      writable: true,
      configurable: true,
    })
    renderHarness()

    expect(window.history.scrollRestoration).toBe('manual')

    scrollTo.mockClear()
    fireEvent.click(screen.getByRole('link', { name: 'go' }))
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0))
  })
})
