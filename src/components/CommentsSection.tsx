import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase/client'
import { useAuth } from '../lib/auth-context'
import { formatDate } from '../lib/format'

interface Comment {
  id: string
  body: string
  status: string
  created_at: string
  author_id: string
}

interface CommentWithAuthor extends Comment {
  authorName: string | null
}

interface CommentsSectionProps {
  articleId: string
}

// Public identity for comment authors. Fetched through the minimal public view
// (public_profile_identity) so we never expose email or auth data.
async function fetchAuthorNames(authorIds: string[]): Promise<Map<string, string | null>> {
  if (authorIds.length === 0) {
    return new Map()
  }
  try {
    const { data, error } = await supabase
      .from('public_profile_identity')
      .select('id, display_name')
      .in('id', authorIds)
    if (error) {
      return new Map()
    }
    const map = new Map<string, string | null>()
    for (const row of data ?? []) {
      map.set(row.id as string, (row.display_name as string | null) ?? null)
    }
    return map
  } catch {
    return new Map()
  }
}

export function CommentsSection({ articleId }: CommentsSectionProps) {
  const { session } = useAuth()
  const [comments, setComments] = useState<CommentWithAuthor[]>([])
  const [loading, setLoading] = useState(true)
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const { data, error } = await supabase
          .from('comments')
          .select('id, body, status, created_at, author_id')
          .eq('article_id', articleId)
          .eq('status', 'approved')
          .order('created_at', { ascending: true })

        if (!active) return
        if (error) {
          setComments([])
          return
        }
        const rows = (data ?? []) as Comment[]
        const authorIds = Array.from(
          new Set(rows.map((c) => c.author_id).filter(Boolean)),
        )
        const names = await fetchAuthorNames(authorIds)
        if (!active) return
        setComments(
          rows.map((c) => ({
            ...c,
            authorName: names.get(c.author_id) ?? null,
          })),
        )
      } catch {
        if (active) setComments([])
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [articleId])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!session?.user?.id || !body.trim()) {
      return
    }
    setSubmitting(true)
    setMessage(null)
    try {
      // Ownership is enforced server-side by RLS (comments_insert_user forces
      // author_id = auth.uid()); the client never implies another identity.
      const { error } = await supabase.from('comments').insert({
        article_id: articleId,
        body: body.trim(),
      })
      if (error) throw error
      setBody('')
      setMessage({ type: 'success', text: 'تم إرسال تعليقك. سيظهر بعد المراجعة.' })
    } catch {
      setMessage({ type: 'error', text: 'حدث خطأ أثناء إرسال التعليق.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="comments-section">
      <h2 className="comments-section__title">
        التعليقات ({comments.length})
      </h2>

      {loading ? (
        <p className="empty-state">جاري تحميل التعليقات...</p>
      ) : comments.length === 0 ? (
        <p className="empty-state">لا توجد تعليقات بعد. كن أول من يعلّق!</p>
      ) : (
        <div className="comments-list">
          {comments.map((comment) => (
            <div key={comment.id} className="comment">
              <div className="comment__meta">
                <span className="comment__author">
                  {comment.authorName || 'مستخدم'}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={comment.created_at}>
                  {formatDate(comment.created_at)}
                </time>
              </div>
              <p className="comment__body">{comment.body}</p>
            </div>
          ))}
        </div>
      )}

      {session ? (
        <form className="comment-form" onSubmit={handleSubmit}>
          <textarea
            className="comment-form__input"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="اكتب تعليقك هنا..."
            rows={3}
            disabled={submitting}
            aria-label="تعليق جديد"
          />
          <div className="comment-form__actions">
            <button
              type="submit"
              className="comment-form__submit"
              disabled={submitting || !body.trim()}
            >
              {submitting ? 'جاري الإرسال...' : 'إرسال التعليق'}
            </button>
          </div>
          {message && (
            <p
              className={`comment-form__message comment-form__message--${message.type}`}
              role={message.type === 'error' ? 'alert' : 'status'}
            >
              {message.text}
            </p>
          )}
        </form>
      ) : (
        <div className="comments-section__login-hint">
          <p>يجب تسجيل الدخول لإضافة تعليق.</p>
          <div className="comments-section__login-actions">
            <Link className="button button--sm" to="/auth/login">
              تسجيل الدخول
            </Link>
            <Link className="button button--sm button--secondary" to="/auth/register">
              إنشاء حساب
            </Link>
          </div>
        </div>
      )}
    </section>
  )
}
