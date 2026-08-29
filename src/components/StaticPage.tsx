import type { ReactNode } from 'react'
import { Container } from './Container'

interface StaticPageProps {
  title: string
  children: ReactNode
}

export function StaticPage({ title, children }: StaticPageProps) {
  return (
    <div className="page-section">
      <Container>
        <article className="static-page">
          <h1>{title}</h1>
          <div className="static-page__body">{children}</div>
        </article>
      </Container>
    </div>
  )
}
