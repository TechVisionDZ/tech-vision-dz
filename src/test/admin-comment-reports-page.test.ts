import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')

describe('admin comment reports page contract', () => {
  it('queries reports with the related comment body/status/article id', () => {
    const src = read('src/admin/pages/AdminCommentReportsPage.tsx')
    expect(src).toContain("from('comment_reports')")
    expect(src).toContain('comment:comments(id, body, status, article_id)')
    expect(src).toContain('normalizeComment')
  })

  it('renders the reported comment content with a safe fallback', () => {
    const src = read('src/admin/pages/AdminCommentReportsPage.tsx')
    expect(src).toContain('r.comment?.body?.trim()')
    expect(src).toContain('\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0645\u064a\u0644 \u0645\u062d\u062a\u0648\u0649 \u0627\u0644\u062a\u0639\u0644\u064a\u0642')
    expect(src).toContain('r.comment?.status')
    expect(src).toContain('r.comment?.article_id')
    expect(src).toContain("whiteSpace: 'pre-wrap'")
    expect(src).toContain("overflowWrap: 'anywhere'")
  })

  it('keeps review/dismiss actions and status filtering', () => {
    const src = read('src/admin/pages/AdminCommentReportsPage.tsx')
    expect(src).toContain("mark(r.id, 'reviewed')")
    expect(src).toContain("mark(r.id, 'dismissed')")
    expect(src).toContain("status !== 'all' && r.status !== status")
    expect(src).toContain("r.status!=='open'")
  })
})
