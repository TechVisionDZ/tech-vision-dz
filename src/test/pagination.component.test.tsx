import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Pagination } from '../components/Pagination'

function renderPagination(
  currentPage: number,
  totalPages: number,
  onPageChange: (page: number) => void,
) {
  return render(
    <Pagination
      currentPage={currentPage}
      totalPages={totalPages}
      onPageChange={onPageChange}
    />,
  )
}

describe('Pagination component', () => {
  it('renders nothing when there is a single page', () => {
    const { container } = renderPagination(1, 1, vi.fn())
    expect(container.firstChild).toBeNull()
  })

  it('renders numbered pages with Arabic prev/next labels', () => {
    renderPagination(2, 5, vi.fn())
    expect(screen.getByRole('button', { name: 'السابق' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'التالي' })).toBeInTheDocument()
    for (const page of [1, 2, 3, 4, 5]) {
      expect(screen.getByRole('button', { name: String(page) })).toBeInTheDocument()
    }
  })

  it('marks the current page with aria-current="page"', () => {
    renderPagination(3, 8, vi.fn())
    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: '4' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('disables the previous button on the first page', () => {
    renderPagination(1, 5, vi.fn())
    expect(screen.getByRole('button', { name: 'السابق' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'التالي' })).toBeEnabled()
  })

  it('disables the next button on the last page', () => {
    renderPagination(5, 5, vi.fn())
    expect(screen.getByRole('button', { name: 'التالي' })).toBeDisabled()
  })

  it('collapses a large range into an ellipsis window', () => {
    renderPagination(5, 20, vi.fn())
    expect(screen.getAllByText('…').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: '1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '20' })).toBeInTheDocument()
  })

  it('calls onPageChange with the clicked page number', () => {
    const onChange = vi.fn()
    renderPagination(2, 5, onChange)
    fireEvent.click(screen.getByRole('button', { name: '4' }))
    expect(onChange).toHaveBeenCalledWith(4)
  })

  it('calls onPageChange with prev/next steps and not beyond the bounds', () => {
    const onChange = vi.fn()
    renderPagination(3, 5, onChange)
    fireEvent.click(screen.getByRole('button', { name: 'السابق' }))
    expect(onChange).toHaveBeenCalledWith(2)
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }))
    expect(onChange).toHaveBeenCalledWith(4)
  })
})