import { supabase } from '../client'

export interface PublicCommentRow {
  id: string
  article_id: string
  author_id: string
  parent_id: string | null
  body: string
  status: 'pending' | 'approved' | 'rejected' | 'hidden' | 'deleted'
  created_at: string
  updated_at: string
  author_name?: string | null
}

export async function getArticleComments(articleId: string): Promise<PublicCommentRow[]> {
  // RLS enforces visibility: anonymous readers get approved comments only;
  // authenticated users additionally get their own comments in any status.
  // Do not add a client-side status filter here or owner visibility breaks.
  const { data, error } = await supabase
    .from('comments')
    .select('id, article_id, author_id, parent_id, body, status, created_at, updated_at')
    .eq('article_id', articleId)
    .order('created_at', { ascending: true })
  if (error) return []
  return (data ?? []) as PublicCommentRow[]
}

/** @deprecated Use getArticleComments. Kept for compatibility. */
export const getApprovedComments = getArticleComments

export async function createComment(input: { articleId: string; body: string; parentId?: string | null }): Promise<{ error?: string }> {
  const body = input.body.trim()
  if (body.length < 2 || body.length > 2000) return { error: 'invalid' }
  const { data: userData } = await supabase.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return { error: 'auth' }
  const { error } = await supabase.from('comments').insert({
    article_id: input.articleId,
    author_id: uid,
    parent_id: input.parentId ?? null,
    body,
    status: 'pending',
  })
  if (error) return { error: error.message }
  return {}
}

export async function updateOwnComment(commentId: string, body: string): Promise<{ error?: string }> {
  const trimmed = body.trim()
  if (trimmed.length < 2 || trimmed.length > 2000) return { error: 'invalid' }
  const { error } = await supabase.from('comments').update({ body: trimmed }).eq('id', commentId)
  if (error) return { error: error.message }
  return {}
}

export async function deleteOwnComment(commentId: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('comments').delete().eq('id', commentId)
  if (error) return { error: error.message }
  return {}
}

export async function toggleCommentLike(commentId: string, liked: boolean): Promise<{ error?: string }> {
  const { data: userData } = await supabase.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return { error: 'auth' }
  if (liked) {
    const { error } = await supabase.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', uid)
    if (error) return { error: error.message }
    return {}
  }
  const { error } = await supabase.from('comment_likes').insert({ comment_id: commentId, user_id: uid })
  if (error) return { error: error.message }
  return {}
}

export async function getMyCommentLikes(commentIds: string[]): Promise<string[]> {
  if (commentIds.length === 0) return []
  const { data: userData } = await supabase.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return []
  const { data } = await supabase.from('comment_likes').select('comment_id').eq('user_id', uid).in('comment_id', commentIds)
  return ((data ?? []) as Array<{ comment_id: string }>).map((r) => r.comment_id)
}

export async function getCommentLikeCounts(commentIds: string[]): Promise<Record<string, number>> {
  if (commentIds.length === 0) return {}
  const { data, error } = await supabase.rpc('get_comment_like_counts', { p_comment_ids: commentIds })
  if (error || !data) return {}
  const out: Record<string, number> = {}
  for (const row of data as Array<{ comment_id: string; likes_count: number | string }>) out[row.comment_id] = Number(row.likes_count ?? 0)
  return out
}

export async function reportComment(commentId: string, reason: string): Promise<{ error?: string }> {
  const trimmed = reason.trim()
  if (trimmed.length < 3) return { error: 'invalid' }
  const { data: userData } = await supabase.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return { error: 'auth' }
  const { error } = await supabase.from('comment_reports').insert({ comment_id: commentId, reporter_user_id: uid, reason: trimmed })
  if (error) return { error: error.message }
  return {}
}
