import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { htmlDir, htmlLang, type LanguageCode } from '../lib/locale'
import { getCommentUiStrings } from '../lib/uiStrings'
import {
  createComment,
  deleteOwnComment,
  getArticleComments,
  getCommentLikeCounts,
  getMyCommentLikes,
  reportComment,
  toggleCommentLike,
  updateOwnComment,
  type PublicCommentRow,
} from '../lib/supabase/queries/comments'

interface Props {
  articleId: string
  language: LanguageCode
}

type CommentNode = PublicCommentRow & { replies: CommentNode[] }

function buildTree(rows: PublicCommentRow[]): CommentNode[] {
  const byId = new Map<string, CommentNode>()
  for (const row of rows) byId.set(row.id, { ...row, replies: [] })
  const roots: CommentNode[] = []
  for (const node of byId.values()) {
    if (node.parent_id && byId.has(node.parent_id)) byId.get(node.parent_id)!.replies.push(node)
    else roots.push(node)
  }
  return roots
}

export function ArticleComments({ articleId, language }: Props) {
  const { session } = useAuth()
  const userId = session?.user?.id ?? null
  const t = getCommentUiStrings(language)
  const lang = htmlLang(language)
  const dir = htmlDir(language)

  const [rows, setRows] = useState<PublicCommentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [likes, setLikes] = useState<Record<string, number>>({})
  const [mine, setMine] = useState<Set<string>>(new Set())
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [replyDraft, setReplyDraft] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const data = await getArticleComments(articleId)
      setRows(data)
      const ids = data.filter((c) => c.status === 'approved').map((c) => c.id)
      const [counts, myLikes] = await Promise.all([getCommentLikeCounts(ids), getMyCommentLikes(ids)])
      setLikes(counts)
      setMine(new Set(myLikes))
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [articleId])

  useEffect(() => {
    // Initial load when article changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load])

  const tree = useMemo(() => buildTree(rows), [rows])

  async function submit(parentId: string | null) {
    const body = (parentId ? replyDraft : draft).trim()
    if (body.length < 2 || body.length > 2000) { setError(t.invalid); return }
    if (!userId) { setError(t.authRequired); return }
    setSubmitting(true)
    setError(null)
    const res = await createComment({ articleId, body, parentId })
    setSubmitting(false)
    if (res.error) { setError(res.error === 'auth' ? t.authRequired : res.error === 'invalid' ? t.invalid : t.loadError); return }
    if (parentId) { setReplyDraft(''); setReplyTo(null) } else { setDraft('') }
    setNotice(t.pendingNotice)
    await load()
  }

  async function onLike(commentId: string) {
    if (!userId) { setError(t.authRequired); return }
    const liked = mine.has(commentId)
    setBusy(commentId)
    const res = await toggleCommentLike(commentId, liked)
    setBusy(null)
    if (res.error) { setError(res.error === 'auth' ? t.authRequired : t.loadError); return }
    setMine((prev) => {
      const next = new Set(prev)
      if (liked) next.delete(commentId); else next.add(commentId)
      return next
    })
    setLikes((prev) => ({ ...prev, [commentId]: Math.max(0, (prev[commentId] ?? 0) + (liked ? -1 : 1)) }))
  }

  async function onReport(commentId: string) {
    if (!userId) { setError(t.authRequired); return }
    const reason = window.prompt(t.reportPrompt)
    if (!reason) return
    setBusy(commentId)
    const res = await reportComment(commentId, reason)
    setBusy(null)
    if (res.error) {
      const msg = (res.error || '').toLowerCase()
      setNotice(msg.includes('duplicate') || msg.includes('unique') ? t.reportDuplicate : t.reportError)
      return
    }
    setNotice(t.reportSent)
  }

  async function onSaveEdit(commentId: string) {
    const body = editDraft.trim()
    if (body.length < 2 || body.length > 2000) { setError(t.invalid); return }
    setBusy(commentId)
    const res = await updateOwnComment(commentId, body)
    setBusy(null)
    if (res.error) { setError(t.loadError); return }
    setRows((prev) => prev.map((c) => c.id === commentId ? { ...c, body, updated_at: new Date().toISOString() } : c))
    setEditing(null)
    setEditDraft('')
  }

  async function onDelete(commentId: string) {
    if (!window.confirm(t.deleteConfirm)) return
    setBusy(commentId)
    const res = await deleteOwnComment(commentId)
    setBusy(null)
    if (res.error) { setError(t.loadError); return }
    setRows((prev) => prev.filter((c) => c.id !== commentId && c.parent_id !== commentId))
  }

  function statusLabel(status: PublicCommentRow['status']): string | null {
    switch (status) {
      case 'pending': return t.statusPending
      case 'rejected': return t.statusRejected
      case 'hidden': return t.statusHidden
      case 'deleted': return t.statusDeleted
      default: return null
    }
  }

  function renderNode(node: CommentNode, depth: number) {
    const isOwner = !!userId && userId === node.author_id
    const isApproved = node.status === 'approved'
    const liked = mine.has(node.id)
    const isEditing = editing === node.id
    const created = new Date(node.created_at)
    const edited = node.updated_at && node.updated_at !== node.created_at
    const ownStatus = isOwner ? statusLabel(node.status) : null
    return (
      <li key={node.id} className={`comment${depth > 0 ? ' comment--reply' : ''}`} data-status={node.status}>
        <div className="comment__meta">
          <span className="comment__author">{isOwner ? 'You' : t.title}</span>
          <time className="comment__time" dateTime={node.created_at} dir="ltr">
            {Number.isNaN(created.getTime()) ? '' : created.toLocaleString()}
          </time>
          {edited ? <span className="comment__edited">{t.edited}</span> : null}
          {ownStatus ? <span className={`comment__status comment__status--${node.status}`}>{ownStatus}</span> : null}
        </div>
        {isEditing ? (
          <div className="comment__edit">
            <textarea className="comment__textarea" value={editDraft} onChange={(e) => setEditDraft(e.target.value)} rows={3} maxLength={2000} />
            <div className="comment__actions">
              <button type="button" className="button button--primary button--sm" disabled={busy === node.id} onClick={() => void onSaveEdit(node.id)}>{t.save}</button>
              <button type="button" className="button button--secondary button--sm" onClick={() => { setEditing(null); setEditDraft('') }}>{t.cancel}</button>
            </div>
          </div>
        ) : (
          <p className="comment__body">{node.body}</p>
        )}
        <div className="comment__actions">
          {isApproved && (
            <button type="button" className="comment__action" disabled={busy === node.id} onClick={() => void onLike(node.id)} aria-pressed={liked}>
              {liked ? t.liked : t.like}{typeof likes[node.id] === 'number' ? ` (${likes[node.id]})` : ''}
            </button>
          )}
          {isApproved && depth === 0 && (
            <button type="button" className="comment__action" onClick={() => { setReplyTo(node.id); setReplyDraft('') }}>{t.reply}</button>
          )}
          {isOwner && !isEditing && (
            <>
              <button type="button" className="comment__action" onClick={() => { setEditing(node.id); setEditDraft(node.body) }}>{t.edit}</button>
              <button type="button" className="comment__action comment__action--danger" disabled={busy === node.id} onClick={() => void onDelete(node.id)}>{t.delete}</button>
            </>
          )}
          {!isOwner && isApproved && (
            <button type="button" className="comment__action" disabled={busy === node.id} onClick={() => void onReport(node.id)}>{t.report}</button>
          )}
        </div>
        {replyTo === node.id && isApproved && (
          <div className="comment__reply-form">
            <textarea className="comment__textarea" value={replyDraft} onChange={(e) => setReplyDraft(e.target.value)} rows={3} maxLength={2000} placeholder={t.writePlaceholder} />
            <div className="comment__actions">
              <button type="button" className="button button--primary button--sm" disabled={submitting} onClick={() => void submit(node.id)}>{submitting ? t.submitting : t.submit}</button>
              <button type="button" className="button button--secondary button--sm" onClick={() => { setReplyTo(null); setReplyDraft('') }}>{t.cancel}</button>
            </div>
          </div>
        )}
        {node.replies.length > 0 && (
          <ul className="comment-list comment-list--replies">
            {node.replies.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    )
  }

  return (
    <section className="article-comments" aria-labelledby="article-comments-title" lang={lang} dir={dir}>
      <div className="article-comments__header">
        <h2 id="article-comments-title" className="article-comments__title">{t.title}</h2>
        <span className="article-comments__count">{rows.length} {t.count}</span>
      </div>

      {notice && <p className="article-comments__notice" role="status">{notice}</p>}
      {error && <p className="article-comments__error" role="alert">{error}</p>}

      {session ? (
        <div className="article-comments__form">
          <label className="sr-only" htmlFor="article-comment-body">{t.title}</label>
          <textarea id="article-comment-body" className="comment__textarea" value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} maxLength={2000} placeholder={t.writePlaceholder} />
          <div className="comment__actions">
            <button type="button" className="button button--primary" disabled={submitting} onClick={() => void submit(null)}>
              {submitting ? t.submitting : t.submit}
            </button>
          </div>
          <p className="article-comments__hint">{t.pendingNotice}</p>
        </div>
      ) : (
        <div className="article-comments__signin">
          <p>{t.signInToComment}</p>
          <Link className="button button--secondary" to="/auth/login" state={{ from: window.location.pathname + window.location.search }}>
            {t.signIn}
          </Link>
        </div>
      )}

      {loading ? (
        <p className="article-comments__state">{t.loading}</p>
      ) : loadError ? (
        <p className="article-comments__state article-comments__state--error">{t.loadError}</p>
      ) : tree.length === 0 ? (
        <p className="article-comments__state">{t.empty}</p>
      ) : (
        <ul className="comment-list">
          {tree.map((node) => renderNode(node, 0))}
        </ul>
      )}
    </section>
  )
}
