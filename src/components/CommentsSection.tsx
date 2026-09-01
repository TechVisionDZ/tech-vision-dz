import { useEffect, useState } from 'react'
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

interface CommentsSectionProps {
  articleId: string
}

export function CommentsSection({ articleId }: CommentsSectionProps) {
  const { session } = useAuth()
  const [comments, setComments] = useState<Comment[]>([])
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
        } else {
          setComments(data ?? [])
        }
      } catch {
        if (active) setComments([])
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [articleId])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!session?.user?.id || !body.trim()) {
      return
    }
    setSubmitting(true)
    setMessage(null)
    try {
      const { error } = await supabase.from('comments').insert({
        article_id: articleId,
        author_id: session.user.id,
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
        <p className="comments-section__login-hint">
          سجّل الدخول للتعليق على هذا المقال.
        </p>
      )}
    </section>
  )
}
