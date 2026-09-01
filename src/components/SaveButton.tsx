import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { useSavedArticles } from '../lib/saved-articles-context'

interface SaveButtonProps {
  articleId: string
  className?: string
}

// Bookmark/save toggle. Requires a signed-in user; guests are sent to login.
// Authorization is enforced server-side by RLS on saved_articles; this UI only
// mirrors state via the SavedArticlesContext.
export function SaveButton({ articleId, className = '' }: SaveButtonProps) {
  const { session } = useAuth()
  const { isSaved, loaded, toggle } = useSavedArticles()
  const navigate = useNavigate()

  if (!session) {
    return (
      <button
        type="button"
        className={`save-btn save-btn--save ${className}`.trim()}
        onClick={() => navigate('/auth/login', { state: { from: window.location.pathname } })}
      >
        <span>حفظ المقال</span>
      </button>
    )
  }

  const saved = isSaved(articleId)
  return (
    <button
      type="button"
      className={`save-btn${saved ? ' save-btn--saved' : ' save-btn--save'} ${className}`.trim()}
      disabled={!loaded}
      aria-pressed={saved}
      onClick={() => void toggle(articleId)}
    >
      <span>{saved ? 'محفوظ' : 'حفظ المقال'}</span>
    </button>
  )
}
