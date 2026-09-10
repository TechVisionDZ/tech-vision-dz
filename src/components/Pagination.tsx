import { PAGINATION_ELLIPSIS, paginationItems } from '../lib/pagination'

export interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null

  const items = paginationItems(currentPage, totalPages)

  return (
    <nav className="article-pagination" aria-label="التنقل بين الصفحات">
      <button
        type="button"
        className="article-pagination__btn"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-disabled={currentPage <= 1 || undefined}
      >
        السابق
      </button>
      <ol className="article-pagination__pages">
        {items.map((item, index) =>
          item === PAGINATION_ELLIPSIS ? (
            <li
              key={`ellipsis-${index}`}
              className="article-pagination__ellipsis"
              aria-hidden="true"
            >
              {PAGINATION_ELLIPSIS}
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                className={
                  item === currentPage
                    ? 'article-pagination__page article-pagination__page--active'
                    : 'article-pagination__page'
                }
                onClick={() => onPageChange(item)}
                aria-current={item === currentPage ? 'page' : undefined}
              >
                <span dir="ltr">{item}</span>
              </button>
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className="article-pagination__btn"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-disabled={currentPage >= totalPages || undefined}
      >
        التالي
      </button>
    </nav>
  )
}