import { useParams } from 'react-router-dom'
import { ArticleEditor } from '../components/ArticleEditor/ArticleEditor'

export function AdminArticleEditorPage() {
  const { id } = useParams<{ id: string }>()
  return <ArticleEditor articleId={id} />
}
