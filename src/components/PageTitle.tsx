interface PageTitleProps {
  title: string
  description?: string
}

// Single primary H1 for listing/index pages. The component renders a visible,
// styled H1 (no hidden headings) so each indexed public page has exactly one
// meaningful primary heading.
export function PageTitle({ title, description }: PageTitleProps) {
  return (
    <header className="page-title-wrap">
      <h1 className="page-title">{title}</h1>
      {description && (
        <p className="page-title__description">{description}</p>
      )}
    </header>
  )
}