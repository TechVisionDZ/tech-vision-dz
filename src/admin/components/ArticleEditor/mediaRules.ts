import type { EditorFormState } from './types'

export type ArticleMediaType = 'image' | 'video'

export function hasImageMedia(state: Pick<EditorFormState, 'coverMediaId' | 'galleryMediaIds'>): boolean {
  return Boolean(state.coverMediaId) || state.galleryMediaIds.length > 0
}

export function hasVideoMedia(state: Pick<EditorFormState, 'videoUrl' | 'videoMediaId'>): boolean {
  return Boolean(state.videoUrl.trim()) || Boolean(state.videoMediaId)
}

// Returns the field patch that removes media of the other type before a switch.
// The caller must show a confirmation before applying it.
export function mediaPatchForType(
  _state: EditorFormState,
  mediaType: ArticleMediaType,
): Partial<EditorFormState> {
  if (mediaType === 'image') {
    return { mediaType, videoUrl: '', videoMediaId: '' }
  }
  return { mediaType, coverMediaId: '', galleryMediaIds: [] }
}

export function validateArticleMediaSelection(state: EditorFormState): string | null {
  if (state.mediaType !== 'image' && state.mediaType !== 'video') {
    return 'يجب اختيار نوع الوسائط: صور أو فيديو'
  }
  if (state.mediaType === 'image') {
    if (hasVideoMedia(state)) {
      return 'مقال الصور لا يمكن أن يحتوي على فيديو مرفوع أو رابط فيديو خارجي'
    }
    return null
  }
  if (hasImageMedia(state)) {
    return 'مقال الفيديو لا يمكن أن يحتوي على صورة غلاف أو معرض صور'
  }
  if (hasVideoMedia(state) && Boolean(state.videoUrl.trim()) && Boolean(state.videoMediaId)) {
    return 'اختر فيديو مرفوعاً واحداً أو رابط فيديو خارجي واحداً فقط'
  }
  return null
}

export function validateArticleForPublish(state: EditorFormState): string | null {
  const selection = validateArticleMediaSelection(state)
  if (selection) return selection
  if (state.mediaType === 'image') {
    if (!hasImageMedia(state)) {
      return 'مقال الصور يتطلب صورة غلاف أو معرض صور قبل النشر'
    }
    return null
  }
  if (!hasVideoMedia(state)) {
    return 'مقال الفيديو يتطلب فيديو مرفوعاً واحداً أو رابط فيديو خارجي واحداً قبل النشر'
  }
  return null
}
