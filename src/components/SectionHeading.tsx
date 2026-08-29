import type { ReactNode } from 'react'

interface SectionHeadingProps {
  title: string
  description?: string
  action?: ReactNode
}

export function SectionHeading({
  title,
  description,
  action,
}: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div className="section-heading__text">
        <h2 className="section-heading__title">{title}</h2>
        {description && (
          <p className="section-heading__description">{description}</p>
        )}
      </div>
      {action && <div className="section-heading__action">{action}</div>}
    </div>
  )
}
