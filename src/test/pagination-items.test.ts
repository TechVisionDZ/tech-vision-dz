import { describe, expect, it } from 'vitest'
import { PAGINATION_ELLIPSIS, paginationItems } from '../lib/pagination'

describe('paginationItems page window', () => {
  it('returns no items for a single page', () => {
    expect(paginationItems(1, 1)).toEqual([])
  })

  it('lists every page up to 7 pages', () => {
    expect(paginationItems(3, 5)).toEqual([1, 2, 3, 4, 5])
    expect(paginationItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('keeps the first pages flat near the start', () => {
    expect(paginationItems(1, 10)).toEqual([
      1,
      2,
      3,
      PAGINATION_ELLIPSIS,
      10,
    ])
    expect(paginationItems(2, 10)).toEqual([
      1,
      2,
      3,
      PAGINATION_ELLIPSIS,
      10,
    ])
    expect(paginationItems(3, 10)).toEqual([
      1,
      2,
      3,
      4,
      PAGINATION_ELLIPSIS,
      10,
    ])
  })

  it('windows the middle pages around the current page', () => {
    expect(paginationItems(4, 10)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      3,
      4,
      5,
      PAGINATION_ELLIPSIS,
      10,
    ])
    expect(paginationItems(7, 10)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      6,
      7,
      8,
      PAGINATION_ELLIPSIS,
      10,
    ])
  })

  it('flattens the trailing pages near the end', () => {
    expect(paginationItems(8, 10)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      8,
      9,
      10,
    ])
    expect(paginationItems(9, 10)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      8,
      9,
      10,
    ])
    expect(paginationItems(10, 10)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      8,
      9,
      10,
    ])
  })

  it('clamps to a 7-item window for a small-range edge case', () => {
    expect(paginationItems(1, 8)).toEqual([
      1,
      2,
      3,
      PAGINATION_ELLIPSIS,
      8,
    ])
    expect(paginationItems(4, 8)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      3,
      4,
      5,
      PAGINATION_ELLIPSIS,
      8,
    ])
  })
})