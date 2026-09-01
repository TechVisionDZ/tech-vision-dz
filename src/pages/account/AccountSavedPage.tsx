import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSavedArticles, unsaveArticle } from '../../lib/supabase/queries/savedArticles'
import { getPublicMediaUrl } from '../../lib/supabase/storage'
import { coverPlaceholderUrl } from '../../lib/coverPlaceholder'
import { formatDate } from '../../lib/format'
import { usePageMeta } from '../../lib/usePageMeta'

interface SavedRow {
  savedAt: string
  id: string
  slug: string
  title: string
  excerpt: string | null
  cover: { bucket: string | null; storagePath: string | null } | null
  publishedAt: string | null
}

export function AccountSavedPage() {
  usePageMeta({ title: 'المقالات المحفوظة', canonicalPath: '/account/saved' })
  const [rows, setRows] = useState<SavedRow[] | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      const items = await getSavedArticles()
      if (active) setRows(items)
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  async function handleRemove(id: string) {
    setRemoving(id)
    const ok = await unsaveArticle(id)
    setRemoving(null)
    if (ok) {
      setRows((prev) => (prev ? prev.filter((r) => r.id !== id) : prev))
    }
  }

  return (
    <div>
      <h1 className="account-title">المقالات المحفوظة</h1>
      {rows === null ? (
        <p className="empty-state">جاري التحميل...</p>
      ) : rows.length === 0 ? (
        <div className="empty-state">
          <p>لا توجد مقالات محفوظة بعد.</p>
          <Link to="/" className="button button--secondary">
            تصفح المقالات
          </Link>
        </div>
      ) : (
        <ul className="saved-list">
          {rows.map((row) => {
            const coverUrl =
              row.cover?.bucket && row.cover.storagePath
                ? getPublicMediaUrl(row.cover.bucket, row.cover.storagePath)
                : coverPlaceholderUrl(row.slug || row.id)
            const coverSrc = coverUrl ?? coverPlaceholderUrl(row.slug || row.id)
            return (
              <li key={row.id} className="saved-item">
                <Link to={`/article/${row.slug}`} className="saved-item__link">
                  <img className="saved-item__cover" src={coverSrc} alt="" loading="lazy" />
                  <span className="saved-item__body">
                    <span className="saved-item__title">{row.title}</span>
                    {row.excerpt && (
                      <span className="saved-item__excerpt">{row.excerpt}</span>
                    )}
                    {row.publishedAt && (
                      <span className="saved-item__date">
                        {formatDate(row.publishedAt)}
                      </span>
                    )}
                  </span>
                </Link>
                <button
                  type="button"
                  className="button button--ghost button--sm saved-item__remove"
                  disabled={removing === row.id}
                  onClick={() => void handleRemove(row.id)}
                >
                  {removing === row.id ? '...' : 'إزالة'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
