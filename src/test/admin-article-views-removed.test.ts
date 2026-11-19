/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const adminQueries = readFileSync(
  resolve(root, 'src/admin/lib/adminQueries.ts'),
  'utf8',
)
const articlesPage = readFileSync(
  resolve(root, 'src/admin/pages/AdminArticlesPage.tsx'),
  'utf8',
)
const dashboardPage = readFileSync(
  resolve(root, 'src/admin/pages/AdminDashboardPage.tsx'),
  'utf8',
)

describe('admin dashboard no longer surfaces article view counts', () => {
  it('does not request views_count in the admin article query', () => {
    const select = adminQueries.match(/const adminArticleSelect = `([\s\S]*?)`/)
    expect(select).not.toBeNull()
    expect(select![1]).not.toContain('views_count')
    expect(adminQueries).not.toContain('views_count')
  })

  it('has no views column, label or cell in the articles table', () => {
    expect(articlesPage).not.toContain('المشاهدات')
    expect(articlesPage).not.toContain('views_count')
  })

  it('keeps the rest of the dashboard statistics intact', () => {
    for (const label of ['المقالات', 'مسودات', 'الكتّاب', 'الرسائل', 'المشتركون']) {
      expect(dashboardPage).toContain(label)
    }
    expect(dashboardPage).not.toContain('المشاهدات')
    expect(dashboardPage).not.toContain('views')
  })

  it('leaves the database untouched: no new migration for this change', () => {
    // The views column, trigger and RPC stay in the schema; only the admin UI
    // stopped reading them. Removing them would be a separate, approved change.
    const dir = resolve(root, 'supabase/migrations')
    const all = readdirSync(dir)
      .filter((file) => file.endsWith('.sql'))
      .map((file) => readFileSync(resolve(dir, file), 'utf8'))
      .join('\n')
    expect(all).toContain('increment_article_views')
  })
})
