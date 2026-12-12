// Constant + pure pagination helpers shared by the listing pages, the
// usePagedList hook and the Pagination component.
export const PAGE_SIZE = 12

// The homepage asks for more stories per request so visitors can discover more
// content before they page. Pagination (?page=) is unchanged: this only changes
// how many cards one homepage page holds.
export const HOME_PAGE_SIZE = 18

export const PAGINATION_ELLIPSIS = '…'

// Collapses a large page range into a compact window: full numbering up to 7
// pages, then 1 … (page-1, page, page+1) … last. Skipped-number gaps collapse
// into a single ellipsis.
export function paginationItems(
  page: number,
  totalPages: number,
): Array<number | typeof PAGINATION_ELLIPSIS> {
  if (totalPages <= 1) return []
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const items: Array<number | typeof PAGINATION_ELLIPSIS> = []
  const add = (n: number) => {
    if (n < 1 || n > totalPages) return
    const last = items[items.length - 1]
    if (typeof last === 'number' && n <= last) return
    items.push(n)
  }
  const maybeEllipsis = (from: number, to: number) => {
    if (to - from >= 2) items.push(PAGINATION_ELLIPSIS)
  }

  add(1)
  if (page <= 3) {
    for (let n = 2; n <= Math.min(3, totalPages - 1); n += 1) add(n)
  } else {
    maybeEllipsis(1, page - 1)
  }

  if (page >= totalPages - 2) {
    for (let n = totalPages - 2; n <= totalPages - 1; n += 1) add(n)
  } else {
    for (
      let n = Math.max(2, page - 1);
      n <= Math.min(totalPages - 1, page + 1);
      n += 1
    ) add(n)
    maybeEllipsis(page + 1, totalPages)
  }

  add(totalPages)
  return items
}