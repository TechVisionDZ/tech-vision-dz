import type { ReactNode } from 'react'

export function AdminLoading({ label = 'جاري التحميل...' }: { label?: string }) {
  return (
    <div className="admin-state admin-state--loading">
      <span className="admin-state__spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  )
}

export function AdminError({
  message = 'حدث خطأ أثناء تحميل البيانات',
  onRetry,
}: {
  message?: string
  onRetry?: () => void
}) {
  return (
    <div className="admin-state admin-state--error" role="alert">
      <p className="admin-state__title">{message}</p>
      {onRetry && (
        <button
          type="button"
          className="admin-btn admin-btn--secondary admin-btn--sm"
          onClick={onRetry}
        >
          إعادة المحاولة
        </button>
      )}
    </div>
  )
}

export function AdminEmpty({ message = 'لا توجد بيانات حالياً' }: { message?: string }) {
  return (
    <div className="admin-state admin-state--empty">
      <p>{message}</p>
    </div>
  )
}

export function AdminPageHeader({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <div className="admin-page-header">
      <div>
        <h1 className="admin-page__title">{title}</h1>
        {subtitle ? <p className="admin-page__intro">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  )
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'مسودة',
  published: 'منشور',
  archived: 'مؤرشف',
  pending: 'قيد الانتظار',
  approved: 'مقبول',
  rejected: 'مرفوض',
  deleted: 'محذوف',
  active: 'نشط',
  paused: 'موقوف مؤقتاً',
  sending: 'قيد الإرسال',
  partial: 'إرسال جزئي',
  sent: 'مرسل',
  failed: 'فشل',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`admin-badge admin-badge--${status}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

export function LanguageChips({
  statuses,
}: {
  statuses: { language_code: string; complete: boolean }[]
}) {
  return (
    <div className="admin-lang-chips">
      {statuses.map((status) => (
        <span
          key={status.language_code}
          className={`admin-lang-chip${
            status.complete ? ' admin-lang-chip--done' : ''
          }`}
        >
          {status.language_code} {status.complete ? '✓' : '—'}
        </span>
      ))}
    </div>
  )
}
