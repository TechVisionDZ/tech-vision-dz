export interface LanguageOption {
  code: string
  native_name: string
  is_primary: boolean
  is_rtl: boolean
}

export interface EditorTranslation {
  language_code: string
  title: string
  slug: string
  excerpt: string
  body: string
  seo_title: string
  meta_description: string
  keywords: string
}

export interface EditorFormState {
  authorId: string
  categoryId: string
  featured: boolean
  readingTimeMinutes: string
  scheduledFor: string
  translations: EditorTranslation[]
  tagIds: string[]
  mediaType: 'image' | 'video' | null
  coverMediaId: string
  galleryMediaIds: string[]
  videoUrl: string
  videoMediaId: string
  softwareName: string
  softwareVersion: string
  downloadUrl: string
  downloadMediaId: string
  affiliateLinkId: string
  downloadLinkId: string
}
