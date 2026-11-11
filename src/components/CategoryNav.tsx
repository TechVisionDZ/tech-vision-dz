import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/site'

interface CategoryNavProps {
  /** Slug of the category being viewed; null/undefined on the all-news page. */
  activeSlug?: string | null
  /** Show an "all news" entry ahead of the categories. */
  includeAll?: boolean
}

// Horizontal category switcher shared by listing pages. It renders only the
// categories the site actually publishes (useSite), never invented ones, and
// scrolls sideways on phones while wrapping onto extra rows on desktop so every
// category stays reachable.
export function CategoryNav({ activeSlug, includeAll = true }: CategoryNavProps) {
  const { categories } = useSite()
  const listRef = useRef<HTMLUListElement | null>(null)
  const activeRef = useRef<HTMLAnchorElement | null>(null)

  // Centre the current category inside the scroller (not the page) so deep
  // categories are visible on load without a horizontal hunt.
  useEffect(() => {
    const list = listRef.current
    const active = activeRef.current
    if (!list || !active) {
      return
    }
    const listRect = list.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    const delta =
      activeRect.left +
      activeRect.width / 2 -
      (listRect.left + listRect.width / 2)
    list.scrollLeft += delta
  }, [activeSlug, categories.length])

  if (categories.length === 0) {
    return null
  }

  return (
    <nav className="category-nav" aria-label="تصفح التصنيفات">
      <ul className="category-nav__list" ref={listRef}>
        {includeAll && (
          <li>
            <Link
              to="/news"
              className={`category-nav__link${
                activeSlug ? '' : ' category-nav__link--active'
              }`}
              aria-current={activeSlug ? undefined : 'page'}
              ref={activeSlug ? undefined : activeRef}
            >
              كل الأخبار
            </Link>
          </li>
        )}
        {categories.map((category) => {
          const active = category.slug === activeSlug
          return (
            <li key={category.id}>
              <Link
                to={`/category/${category.slug}`}
                className={`category-nav__link${
                  active ? ' category-nav__link--active' : ''
                }`}
                aria-current={active ? 'page' : undefined}
                ref={active ? activeRef : undefined}
              >
                {category.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
