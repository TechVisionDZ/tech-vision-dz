import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getCommentUiStrings } from '../lib/uiStrings'

const root = process.cwd()
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')

describe('comment owner visibility frontend contract', () => {
  it('loads article comments without a client-side status filter (RLS owns visibility)', () => {
    const src = read('src/lib/supabase/queries/comments.ts')
    expect(src).toContain('export async function getArticleComments')
    expect(src).toContain(".from('comments')")
    expect(src).toContain(".eq('article_id', articleId)")
    // must not force approved-only filter; RLS handles anon vs owner visibility
    expect(src).not.toMatch(/getArticleComments[\s\S]*?\.eq\('status',\s*'approved'\)/)
    // keep compatibility alias
    expect(src).toContain('export const getApprovedComments = getArticleComments')
  })

  it('gates public interactions to approved comments but keeps owner edit/delete', () => {
    const src = read('src/components/ArticleComments.tsx')
    expect(src).toContain("const isApproved = node.status === 'approved'")
    expect(src).toContain('{isApproved && (')
    expect(src).toContain('{isApproved && depth === 0 && (')
    expect(src).toContain('{!isOwner && isApproved && (')
    // owner controls remain regardless of moderation status
    expect(src).toMatch(/isOwner && !isEditing && \([\s\S]*?onSaveEdit|editDraft/)

    // like counts are only fetched for approved comments
    expect(src).toContain("const ids = data.filter((c) => c.status === 'approved').map((c) => c.id)")
  })

  it('shows localized owner-only moderation status labels in all supported languages', () => {
    const expected = {
      arq: { statusPending: '\u0642\u064a\u062f \u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629', statusRejected: '\u0645\u0631\u0641\u0648\u0636', statusHidden: '\u0645\u062e\u0641\u064a', statusDeleted: '\u0645\u062d\u0630\u0648\u0641' },
      ar: { statusPending: '\u0642\u064a\u062f \u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629', statusRejected: '\u0645\u0631\u0641\u0648\u0636', statusHidden: '\u0645\u062e\u0641\u064a', statusDeleted: '\u0645\u062d\u0630\u0648\u0641' },
      en: { statusPending: 'Pending review', statusRejected: 'Rejected', statusHidden: 'Hidden', statusDeleted: 'Deleted' },
      fr: { statusPending: 'En attente de mod\u00e9ration', statusRejected: 'Rejet\u00e9', statusHidden: 'Masqu\u00e9', statusDeleted: 'Supprim\u00e9' },
      ru: { statusPending: '\u041d\u0430 \u043c\u043e\u0434\u0435\u0440\u0430\u0446\u0438\u0438', statusRejected: '\u041e\u0442\u043a\u043b\u043e\u043d\u0451\u043d', statusHidden: '\u0421\u043a\u0440\u044b\u0442', statusDeleted: '\u0423\u0434\u0430\u043b\u0451\u043d' },
    } as const

    for (const [lang, labels] of Object.entries(expected)) {
      const t = getCommentUiStrings(lang as keyof typeof expected)
      expect(t.statusPending).toBe(labels.statusPending)
      expect(t.statusRejected).toBe(labels.statusRejected)
      expect(t.statusHidden).toBe(labels.statusHidden)
      expect(t.statusDeleted).toBe(labels.statusDeleted)
    }
  })

  it('keeps touched comment UI files free of UTF-8 corruption markers', () => {
    const files = [
      'src/admin/pages/AdminCommentReportsPage.tsx',
      'src/lib/uiStrings.ts',
      'src/components/ArticleComments.tsx',
      'src/components/components.css',
      'src/lib/supabase/queries/comments.ts',
      'src/test/admin-comment-reports-page.test.ts',
      'src/test/comment-owner-visibility.test.ts',
    ]
    for (const file of files) {
      const buf = readFileSync(resolve(root, file))
      // UTF-8 without BOM
      expect(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf).toBe(false)
      const src = buf.toString('utf8')
      expect(src).not.toContain('\uFFFD')
      // No replacement-question-mark corruption runs
      expect(src).not.toMatch(/[?]{3,}/)
    }
  })
})
