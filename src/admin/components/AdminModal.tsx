import type { ReactNode } from 'react'

interface AdminModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}

export function AdminModal({
  title,
  onClose,
  children,
  wide = false,
}: AdminModalProps) {
  return (
    <div className="admin-modal">
      <div
        className={`admin-modal__panel${wide ? ' admin-modal__panel--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="admin-modal__header">
          <h2 className="admin-modal__title">{title}</h2>
          <button
            type="button"
            className="admin-modal__close"
            onClick={onClose}
            aria-label="إغلاق النافذة"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}