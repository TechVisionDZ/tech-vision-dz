import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { usePagedList } from '../hooks/usePagedList'

function Harness({ resetOn }: { resetOn?: readonly unknown[] }) {
  const { page, setPage } = usePagedList({ resetOn })
  const location = useLocation()
  const param = new URLSearchParams(location.search).get('page') ?? '(none)'
  return (
    <div>
      <span data-testid="page">{page}</span>
      <span data-testid="param">{param}</span>
      <button onClick={() => setPage(2)}>set2</button>
      <button onClick={() => setPage(3)}>set3</button>
      <button onClick={() => setPage(1)}>set1</button>
    </div>
  )
}

function renderHarness(
  initialEntries: string[],
  resetOn?: readonly unknown[],
) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/news" element={<Harness resetOn={resetOn} />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('usePagedList', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  it('reads the page from the ?page= query parameter', () => {
    renderHarness(['/news?page=3'])
    expect(screen.getByTestId('page')).toHaveTextContent('3')
    expect(screen.getByTestId('param')).toHaveTextContent('3')
  })

  it('defaults to page 1 when no parameter is present', () => {
    renderHarness(['/news'])
    expect(screen.getByTestId('page')).toHaveTextContent('1')
    expect(screen.getByTestId('param')).toHaveTextContent('(none)')
  })

  it('falls back to page 1 for invalid or non-positive parameters', () => {
    for (const entry of ['/news?page=abc', '/news?page=-2', '/news?page=0']) {
      const view = renderHarness([entry])
      expect(screen.getByTestId('page')).toHaveTextContent('1')
      view.unmount()
    }
  })

  it('updates the URL when setPage is called', () => {
    renderHarness(['/news'])
    fireEvent.click(screen.getByText('set3'))
    expect(screen.getByTestId('param')).toHaveTextContent('3')
    expect(screen.getByTestId('page')).toHaveTextContent('3')
  })

  it('removes the page parameter entirely when setPage(1)', () => {
    renderHarness(['/news?page=4'])
    fireEvent.click(screen.getByText('set1'))
    expect(screen.getByTestId('page')).toHaveTextContent('1')
    expect(screen.getByTestId('param')).toHaveTextContent('(none)')
  })

  it('scrolls to top when the page changes', () => {
    renderHarness(['/news'])
    fireEvent.click(screen.getByText('set2'))
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('resets to page 1 (and clears ?page=) when a resetOn dependency changes', () => {
    const view = renderHarness(['/news?page=3'], ['category-a'])
    fireEvent.click(screen.getByText('set3'))
    expect(screen.getByTestId('param')).toHaveTextContent('3')

    view.rerender(
      <MemoryRouter initialEntries={['/news?page=3']}>
        <Routes>
          <Route
            path="/news"
            element={<Harness resetOn={['category-b']} />}
          />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByTestId('page')).toHaveTextContent('1')
    expect(screen.getByTestId('param')).toHaveTextContent('(none)')
  })
})