import { articles } from '../data/mock'

export function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat('ar-DZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateString))
}

export function getArticleBySlug(slug: string) {
  return articles.find((a) => a.slug === slug)
}
