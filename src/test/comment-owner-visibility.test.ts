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
    const langs = ['arq', 'ar', 'en', 'fr', 'ru'] as const
    for (const lang of langs) {
      const t = getCommentUiStrings(lang)
      expect(t.statusPending).toBeTruthy()
      expect(t.statusRejected).toBeTruthy()
      expect(t.statusHidden).toBeTruthy()
      expect(t.statusDeleted).toBeTruthy()
      // sanity: not accidentally English for non-English locales
      if (lang !== 'en') {
        expect(t.statusPending).not.toBe('Pending review')
      }
    }
  })
})
