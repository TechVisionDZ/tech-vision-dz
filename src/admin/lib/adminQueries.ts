import { supabase } from '../../lib/supabase/client'
import { getActiveLanguages } from '../../lib/supabase/queries'
import {
  MEDIA_BUCKET,
  removeMediaFile,
  uploadMediaFile,
} from '../../lib/supabase/storage'
import type {
  PublicSiteSettings,
  SocialPlatform,
} from '../../lib/supabase/types'
import { DEFAULT_LANGUAGE } from '../../lib/locale'
import { slugify } from '../components/ArticleEditor/slug'

export type ArticleStatus = 'draft' | 'published' | 'archived'

// ---- Composed admin view shapes --------------------------------------------

export interface AdminStats {
  articles: number
  published: number
  drafts: number
  scheduled: number
  categories: number
  authors: number
  tags: number
  newsletterSubscribers: number
  newsletterActive: number
  contactMessages: number
  contactMessagesNew: number
}

export interface AdminArticle {
  id: string
  status: 'draft' | 'published' | 'archived'
  featured: boolean
  pinned: boolean
  pin_priority: number
  published_at: string | null
  scheduled_for: string | null
  created_at: string
  updated_at: string
  title: string | null
  slug: string | null
  authorName: string | null
  categoryName: string | null
}

export interface AdminCategory {
  id: string
  slug: string | null
  parent_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  name: string | null
  local_slug: string | null
  parentName: string | null
  translations: AdminLanguageStatus[]
}

export interface AdminAuthor {
  id: string
  slug: string
  profile_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  name: string | null
  profileEmail: string | null
  translations: AdminLanguageStatus[]
}

export interface AdminTag {
  id: string
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
  label: string | null
  local_slug: string | null
  translations: AdminLanguageStatus[]
}

export interface AdminLanguageStatus {
  language_code: string
  complete: boolean
}

export interface AdminMedia {
  id: string
  type: 'image' | 'video' | 'file'
  original_name: string | null
  mime_type: string | null
  extension: string | null
  width: number | null
  height: number | null
  duration_seconds: number | null
  size_bytes: number | null
  bucket: string | null
  storage_path: string | null
  uploaded_by: string | null
  created_at: string
  uploaderEmail: string | null
}

export interface AdminAuditEntry {
  id: string
  action: string
  table_name: string
  row_id: string | null
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  created_at: string
  actorEmail: string | null
}

// ---- Raw PostgREST join shapes (match the exact projected columns) ---------

interface TranslationSlice {
  language_code: string
}

interface AdminArticleRow {
  id: string
  status: 'draft' | 'published' | 'archived'
  featured: boolean
  pinned: boolean
  pin_priority: number
  published_at: string | null
  scheduled_for: string | null
  created_at: string
  updated_at: string
  article_translations: (TranslationSlice & { title: string; slug: string })[]
  authors: {
    id: string
    author_translations: (TranslationSlice & { display_name: string })[]
  } | null
  categories: {
    id: string
    category_translations: (TranslationSlice & { name: string })[]
  } | null
}

interface AdminCategoryRow {
  id: string
  slug: string | null
  parent_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  category_translations: (TranslationSlice & { name: string; slug: string })[]
}

interface AdminAuthorRow {
  id: string
  slug: string
  profile_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  author_translations: (TranslationSlice & {
    display_name: string
    slug: string
  })[]
  profiles: { id: string; email: string } | null
}

interface AdminTagRow {
  id: string
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
  tag_translations: (TranslationSlice & { label: string; slug: string })[]
}

interface AdminMediaRow {
  id: string
  type: 'image' | 'video' | 'file'
  original_name: string | null
  mime_type: string | null
  extension: string | null
  width: number | null
  height: number | null
  duration_seconds: number | null
  size_bytes: number | null
  bucket: string | null
  storage_path: string | null
  uploaded_by: string | null
  created_at: string
  profiles: { id: string; email: string } | null
}

interface AdminAuditRow {
  id: string
  action: string
  table_name: string
  row_id: string | null
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  created_at: string
  actor_profiles: { id: string; email: string } | null
}

// ---- Stats ----------------------------------------------------------------

export async function getAdminStats(): Promise<AdminStats> {
  const results = await Promise.all([
    supabase.from('articles').select('id', { count: 'exact', head: true }),
    supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published'),
    supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'draft'),
    supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'draft')
      .not('scheduled_for', 'is', null),
    supabase.from('categories').select('id', { count: 'exact', head: true }),
    supabase.from('authors').select('id', { count: 'exact', head: true }),
    supabase.from('tags').select('id', { count: 'exact', head: true }),
    supabase
      .from('newsletter_subscribers')
      .select('id', { count: 'exact', head: true }),
    supabase
      .from('newsletter_subscribers')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('contact_messages')
      .select('id', { count: 'exact', head: true }),
    supabase
      .from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'new'),
  ])

  for (const result of results) {
    if (result.error) {
      throw result.error
    }
  }

  const [
    articles,
    published,
    drafts,
    scheduled,
    categories,
    authors,
    tags,
    newsletterSubscribers,
    newsletterActive,
    contactMessages,
    contactMessagesNew,
  ] = results

  return {
    articles: articles.count ?? 0,
    published: published.count ?? 0,
    drafts: drafts.count ?? 0,
    scheduled: scheduled.count ?? 0,
    categories: categories.count ?? 0,
    authors: authors.count ?? 0,
    tags: tags.count ?? 0,
    newsletterSubscribers: newsletterSubscribers.count ?? 0,
    newsletterActive: newsletterActive.count ?? 0,
    contactMessages: contactMessages.count ?? 0,
    contactMessagesNew: contactMessagesNew.count ?? 0,
  }
}

// ---- Articles -------------------------------------------------------------

const adminArticleSelect = `
  id,
  status,
  featured,
  pinned,
  pin_priority,
  published_at,
  scheduled_for,
  created_at,
  updated_at,
  article_translations (
    language_code, title, slug
  ),
  authors (
    id, author_translations ( language_code, display_name )
  ),
  categories (
    id, category_translations ( language_code, name )
  )
`

function mapAdminArticle(row: AdminArticleRow): AdminArticle {
  const tr = row.article_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
  return {
    id: row.id,
    status: row.status,
    featured: row.featured,
    pinned: row.pinned,
    pin_priority: row.pin_priority,
    published_at: row.published_at,
    scheduled_for: row.scheduled_for,
    created_at: row.created_at,
    updated_at: row.updated_at,
    title: tr?.title ?? null,
    slug: tr?.slug ?? null,
    authorName:
      row.authors?.author_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
        ?.display_name ?? null,
    categoryName:
      row.categories?.category_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
        ?.name ?? null,
  }
}

export async function getAdminArticles(options: {
  status?: AdminArticle['status']
  featured?: boolean
}): Promise<AdminArticle[]> {
  let query = supabase
    .from('articles')
    .select(adminArticleSelect)
    .order('updated_at', { ascending: false })
    .order('created_at', { ascending: false })

  if (options.status) {
    query = query.eq('status', options.status)
  }
  if (typeof options.featured === 'boolean') {
    query = query.eq('featured', options.featured)
  }

  const { data, error } = await query
  if (error) {
    throw error
  }
  return (data ?? []).map((row) => mapAdminArticle(row as unknown as AdminArticleRow))
}

export async function getRecentArticles(limit = 5): Promise<AdminArticle[]> {
  const { data, error } = await supabase
    .from('articles')
    .select(adminArticleSelect)
    .order('updated_at', { ascending: false })
    .limit(limit)
  if (error) {
    throw error
  }
  return (data ?? []).map((row) => mapAdminArticle(row as unknown as AdminArticleRow))
}

// ---- Categories -----------------------------------------------------------

const adminCategorySelect = `
  id,
  slug,
  parent_id,
  sort_order,
  is_active,
  created_at,
  updated_at,
  category_translations ( language_code, name, slug )
`

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const { data, error } = await supabase
    .from('categories')
    .select(adminCategorySelect)
    .order('sort_order', { ascending: true })

  if (error) {
    throw error
  }
  const rows = (data ?? []) as unknown as AdminCategoryRow[]

  const nameByParent = new Map<string, string>()
  for (const r of rows) {
    const tr = r.category_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
    if (tr) nameByParent.set(r.id, tr.name)
  }

  return rows.map((row) => {
    const tr = row.category_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
    return {
      id: row.id,
      slug: row.slug,
      parent_id: row.parent_id,
      is_active: row.is_active,
      created_at: row.created_at,
      updated_at: row.updated_at,
      name: tr?.name ?? null,
      local_slug: tr?.slug ?? null,
      parentName: row.parent_id ? (nameByParent.get(row.parent_id) ?? null) : null,
      translations: languageStatus(row.category_translations),
    }
  })
}

function languageStatus(
  translations: {
    language_code: string
    slug: string
    display_name?: string
    name?: string
    label?: string
  }[],
): AdminLanguageStatus[] {
  return translations.map((translation) => ({
    language_code: translation.language_code,
    complete:
      String(
        translation.display_name ??
          translation.name ??
          translation.label ??
          '',
      ).trim().length > 0 && String(translation.slug ?? '').trim().length > 0,
  }))
}

// ---- Authors --------------------------------------------------------------

const adminAuthorSelect = `
  id,
  slug,
  profile_id,
  is_active,
  created_at,
  updated_at,
  author_translations ( language_code, display_name, slug ),
  profiles ( id, email )
`

export async function getAdminAuthors(): Promise<AdminAuthor[]> {
  const { data, error } = await supabase
    .from('authors')
    .select(adminAuthorSelect)
    .order('created_at', { ascending: true })

  if (error) {
    throw error
  }
  const rows = (data ?? []) as unknown as AdminAuthorRow[]
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    profile_id: row.profile_id,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    name:
      row.author_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
        ?.display_name ?? null,
    profileEmail: row.profiles?.email ?? null,
    translations: languageStatus(row.author_translations),
  }))
}

// ---- Tags -----------------------------------------------------------------

const adminTagSelect = `
  id,
  slug,
  sort_order,
  is_active,
  created_at,
  updated_at,
  tag_translations ( language_code, label, slug )
`

export async function getAdminTags(): Promise<AdminTag[]> {
  const { data, error } = await supabase
    .from('tags')
    .select(adminTagSelect)
    .order('sort_order', { ascending: true })

  if (error) {
    throw error
  }
  const rows = (data ?? []) as unknown as AdminTagRow[]
  return rows.map((row) => {
    const tr = row.tag_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
    return {
      id: row.id,
      slug: row.slug,
      is_active: row.is_active,
      created_at: row.created_at,
      updated_at: row.updated_at,
      label: tr?.label ?? null,
      local_slug: tr?.slug ?? null,
      translations: languageStatus(row.tag_translations),
    }
  })
}

// ---- Media ----------------------------------------------------------------

const adminMediaSelect = `
  id,
  type,
  original_name,
  mime_type,
  extension,
  width,
  height,
  duration_seconds,
  size_bytes,
  bucket,
  storage_path,
  uploaded_by,
  created_at,
  profiles ( id, email )
`

function mapAdminMedia(row: AdminMediaRow): AdminMedia {
  return {
    id: row.id,
    type: row.type,
    original_name: row.original_name,
    mime_type: row.mime_type,
    extension: row.extension,
    width: row.width,
    height: row.height,
    duration_seconds: row.duration_seconds,
    size_bytes: row.size_bytes,
    bucket: row.bucket,
    storage_path: row.storage_path,
    uploaded_by: row.uploaded_by,
    created_at: row.created_at,
    uploaderEmail: row.profiles?.email ?? null,
  }
}

export async function getAdminMedia(): Promise<AdminMedia[]> {
  const { data, error } = await supabase
    .from('media')
    .select(adminMediaSelect)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }
  const rows = (data ?? []) as unknown as AdminMediaRow[]
  return rows.map(mapAdminMedia)
}

// ---- Media mutations (Phase E) ----------------------------------------------

function mediaKindFromMime(mimeType: string): 'image' | 'video' | 'file' {
  if (mimeType.startsWith('image/')) {
    return 'image'
  }
  if (mimeType.startsWith('video/')) {
    return 'video'
  }
  return 'file'
}

// Upload a file's bytes to Storage, then register the metadata row. Runs as
// the signed-in admin: the storage objects policy and the media RLS policies
// (0013/0022) accept admin writes; the public bucket URL is safely derived
// client-side. No service-role key is used.
export async function uploadAdminMedia(
  file: File,
  uploadedBy: string,
): Promise<AdminMedia> {
  const kind = mediaKindFromMime(file.type)
  const { path } = await uploadMediaFile({ file, folder: `${kind}/${uploadedBy}` })

  const { data, error } = await supabase
    .from('media')
    .insert({
      type: kind,
      original_name: file.name,
      mime_type: file.type || null,
      extension: file.name.split('.').pop()?.toLowerCase() || null,
      size_bytes: file.size,
      bucket: MEDIA_BUCKET,
      storage_path: path,
      uploaded_by: uploadedBy,
    })
    .select(adminMediaSelect)
    .single()

  if (error) {
    // Rolling back a failed metadata insert: remove the orphan object.
    await removeMediaFile(path)
    throw error
  }
  return mapAdminMedia(data as unknown as AdminMediaRow)
}

export async function deleteAdminMedia(
  id: string,
): Promise<{ original_name: string | null; type: string | null } | null> {
  const { data, error } = await supabase
    .from('media')
    .select('bucket, storage_path, original_name, type')
    .eq('id', id)
    .single()
  if (error) {
    throw error
  }

  const { count: refCount, error: refError } = await supabase
    .from('article_media')
    .select('media_id', { count: 'exact', head: true })
    .eq('media_id', id)
  if (refError) {
    throw refError
  }
  if ((refCount ?? 0) > 0) {
    throw new Error(
      'media-in-use',
    )
  }

  // Best-effort object removal: a stale object should never block deleting the
  // metadata row. Referenced media is blocked above, so linked article_media
  // rows are guaranteed absent here.
  if (data.storage_path) {
    await removeMediaFile(data.storage_path)
  }

  const { error: deleteError } = await supabase.from('media').delete().eq('id', id)
  if (deleteError) {
    throw deleteError
  }
  return { original_name: data.original_name, type: data.type }
}

// ---- Audit log ------------------------------------------------------------

const adminAuditSelect = `
  id,
  actor_id,
  action,
  table_name,
  row_id,
  old_value,
  new_value,
  created_at,
  actor_profiles:profiles!admin_audit_log_actor_id_fkey ( id, email )
`

export async function getAdminAuditLog(): Promise<AdminAuditEntry[]> {
  const { data, error } = await supabase
    .from('admin_audit_log')
    .select(adminAuditSelect)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }
  const rows = (data ?? []) as unknown as AdminAuditRow[]
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    table_name: row.table_name,
    row_id: row.row_id,
    old_value: row.old_value,
    new_value: row.new_value,
    created_at: row.created_at,
    actorEmail: row.actor_profiles?.email ?? null,
  }))
}

// ============================================================================
// Contact messages (inbox)
// ============================================================================

export type ContactMessageStatus = 'new' | 'read' | 'archived'

export interface AdminContactMessage {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: ContactMessageStatus
  created_at: string
  updated_at: string
}

const contactMessageSelect = `
  id, name, email, subject, message, status, created_at, updated_at
`

export async function getContactMessages(options?: {
  status?: ContactMessageStatus
}): Promise<AdminContactMessage[]> {
  let query = supabase.from('contact_messages').select(contactMessageSelect)
  if (options?.status) {
    query = query.eq('status', options.status)
  }
  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) {
    throw error
  }
  return (data ?? []) as unknown as AdminContactMessage[]
}

export async function setContactMessageStatus(
  id: string,
  status: ContactMessageStatus,
): Promise<void> {
  const { error } = await supabase
    .from('contact_messages')
    .update({ status })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  const { error } = await supabase
    .from('contact_messages')
    .delete()
    .eq('id', id)
  if (error) {
    throw error
  }
}

// ============================================================================
// Article Editor (Phase D)
// ============================================================================

export interface EditorAuthorOption {
  id: string
  profile_id: string | null
  names: Record<string, string>
}

export interface EditorCategoryOption {
  id: string
  names: Record<string, string>
}

export interface EditorTagOption {
  id: string
  names: Record<string, string>
}

export interface EditorMediaOption {
  id: string
  type: 'image' | 'video' | 'file'
  original_name: string | null
  bucket: string | null
  storage_path: string | null
}

function displayName(
  names: Record<string, string>,
  languageCode: string,
): string {
  return names[languageCode] ?? names[DEFAULT_LANGUAGE] ?? ''
}

export { displayName }

function toNamesMap(
  rows: { language_code: string; label: string }[],
): Record<string, string> {
  const map: Record<string, string> = {}
  for (const row of rows) {
    map[row.language_code] = row.label
  }
  return map
}

export async function getEditorAuthors(): Promise<EditorAuthorOption[]> {
  const { data, error } = await supabase
    .from('authors')
    .select(
      'id, profile_id, is_active, author_translations ( language_code, display_name )',
    )
    .eq('is_active', true)
    .order('created_at', { ascending: true })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    profile_id: row.profile_id,
    names: toNamesMap(
      row.author_translations.map(
        (t: { language_code: string; display_name: string }) => ({
          language_code: t.language_code,
          label: t.display_name,
        }),
      ),
    ),
  }))
}

export async function getEditorCategories(): Promise<EditorCategoryOption[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, is_active, category_translations ( language_code, name )')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    names: toNamesMap(
      row.category_translations.map(
        (t: { language_code: string; name: string }) => ({
          language_code: t.language_code,
          label: t.name,
        }),
      ),
    ),
  }))
}

export async function getEditorTags(): Promise<EditorTagOption[]> {
  const { data, error } = await supabase
    .from('tags')
    .select('id, is_active, tag_translations ( language_code, label )')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    names: toNamesMap(
      row.tag_translations.map(
        (t: { language_code: string; label: string }) => ({
          language_code: t.language_code,
          label: t.label,
        }),
      ),
    ),
  }))
}

// Media available for picking an article cover / video / download (Phase D/E).
export async function getEditorMedia(): Promise<EditorMediaOption[]> {
  const { data, error } = await supabase
    .from('media')
    .select('id, type, original_name, bucket, storage_path')
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    type: row.type,
    original_name: row.original_name,
    bucket: row.bucket,
    storage_path: row.storage_path,
  }))
}

export interface ArticleTranslationInput {
  language_code: string
  title: string
  slug: string
  excerpt: string
  body: string
  seo_title: string
  meta_description: string
  keywords: string
}

export interface ArticleEditorDraftInput {
  author_id: string | null
  category_id: string | null
  featured: boolean
  reading_time_minutes: number | null
  scheduled_for: string | null
  translations: ArticleTranslationInput[]
  // Explicit opt-in for removing translations. The editor has no removal
  // action today, so omitting this field preserves every existing row.
  removed_language_codes?: string[]
  tag_ids: string[]
  media_type: 'image' | 'video'
  cover_media_id: string | null
  gallery_media_ids: string[]
  video_url: string | null
  video_media_id: string | null
  software_name: string | null
  software_version: string | null
  download_url: string | null
  download_media_id: string | null
  affiliate_link_id: string | null
  download_link_id: string | null
}

export interface ArticleForEdit {
  id: string
  status: ArticleStatus
  media_type: 'image' | 'video' | null
  author_id: string | null
  category_id: string | null
  featured: boolean
  published_at: string | null
  scheduled_for: string | null
  reading_time_minutes: number | null
  translations: ArticleTranslationInput[]
  tag_ids: string[]
  cover_media_id: string | null
  gallery_media_ids: string[]
  video_url: string | null
  video_media_id: string | null
  software_name: string | null
  software_version: string | null
  download_url: string | null
  download_media_id: string | null
  affiliate_link_id: string | null
  download_link_id: string | null
}

function toTranslationInput(
  t: {
    language_code: string
    title: string
    slug: string
    excerpt: string | null
    body: string | null
    seo_title: string | null
    meta_description: string | null
    keywords: string | null
  },
): ArticleTranslationInput {
  return {
    language_code: t.language_code,
    title: t.title,
    slug: t.slug,
    excerpt: t.excerpt ?? '',
    body: t.body ?? '',
    seo_title: t.seo_title ?? '',
    meta_description: t.meta_description ?? '',
    keywords: t.keywords ?? '',
  }
}

const articleEditSelect = `
  id, status, author_id, category_id, featured, published_at, scheduled_for,
  reading_time_minutes, media_type, video_url, software_name, software_version, download_url,
  affiliate_link_id, download_link_id,
  article_translations (
    language_code, title, slug, excerpt, body, seo_title, meta_description, keywords
  ),
  article_tags ( tag_id ),
  article_media ( role, media_id, sort_order )
`

export async function getArticleForEdit(id: string): Promise<ArticleForEdit | null> {
  const { data, error } = await supabase
    .from('articles')
    .select(articleEditSelect)
    .eq('id', id)
    .single()

  if (error) {
    throw error
  }
  if (!data) {
    return null
  }
  const allMedia = ((data.article_media as
    | { role: string; media_id: string; sort_order: number | null }[]
    | undefined) ?? []).map((m) => ({ ...m, sort_order: m.sort_order ?? 0 }))
  const mediaByRole = new Map(
    allMedia.map((m) => [m.role, m.media_id]),
  )
  const galleryMediaIds = allMedia
    .filter((m) => m.role === 'gallery')
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((m) => m.media_id)
  return {
    id: data.id,
    status: data.status,
    author_id: data.author_id,
    category_id: data.category_id,
    featured: data.featured,
    published_at: data.published_at,
    scheduled_for: data.scheduled_for,
    reading_time_minutes: data.reading_time_minutes,
    video_url: data.video_url ?? null,
    software_name: data.software_name ?? null,
    software_version: data.software_version ?? null,
    download_url: data.download_url ?? null,
    affiliate_link_id: data.affiliate_link_id ?? null,
    download_link_id: data.download_link_id ?? null,
    translations: (data.article_translations ?? []).map(toTranslationInput),
    tag_ids: (data.article_tags ?? []).map(
      (t: { tag_id: string }) => t.tag_id,
    ),
    media_type: data.media_type === 'video' ? 'video' : data.media_type === 'image' ? 'image' : null,
    cover_media_id: mediaByRole.get('cover') ?? null,
    gallery_media_ids: galleryMediaIds,
    video_media_id: mediaByRole.get('video') ?? null,
    download_media_id: mediaByRole.get('download') ?? null,
  }
}

// Allowlist validation: language codes are short, lowercase, alphabetic
// tokens (e.g. 'arq', 'ru', 'fr'). Reject anything else before it can reach a
// filter/upsert so malformed values cannot break out of a server filter
// (defense-in-depth against SQL-injection-style filter tampering).
const LANGUAGE_CODE_RE = /^[a-z]{2,3}$/

function assertLanguageCodes(codes: string[]): void {
  if (!codes.every((code) => LANGUAGE_CODE_RE.test(code))) {
    throw new Error('Invalid language code')
  }
  if (new Set(codes).size !== codes.length) {
    throw new Error('Duplicate language code')
  }
}

async function saveTranslations(
  articleId: string,
  translations: ArticleTranslationInput[],
  removedLanguageCodes: string[] = [],
): Promise<void> {
  const codes = translations.map((t) => t.language_code)
  assertLanguageCodes(codes)
  assertLanguageCodes(removedLanguageCodes)

  // A language cannot be both saved and removed in the same operation.
  const kept = new Set(codes)
  if (removedLanguageCodes.some((code) => kept.has(code))) {
    throw new Error('Cannot remove and keep the same language')
  }

  // Only delete translations the caller explicitly asked to remove. The editor
  // submits every active language, but a partial/empty payload (for example
  // while creating a new article or after a failed language load) must never
  // wipe translations the admin did not remove. `saveableTranslations` also
  // filters incomplete rows, so an implicit "not in this array" delete would
  // silently drop existing Russian/Arabic/French/English translations.
  if (removedLanguageCodes.length > 0) {
    const { error: del } = await supabase
      .from('article_translations')
      .delete()
      .eq('article_id', articleId)
      .in('language_code', removedLanguageCodes)
    if (del) {
      throw del
    }
  }

  if (translations.length === 0) {
    return
  }

  const rows = translations.map((t) => ({
    article_id: articleId,
    language_code: t.language_code,
    title: t.title,
    slug: t.slug,
    excerpt: t.excerpt || null,
    body: t.body || null,
    seo_title: t.seo_title || null,
    meta_description: t.meta_description || null,
    keywords: t.keywords || null,
  }))

  const { error } = await supabase
    .from('article_translations')
    .upsert(rows, { onConflict: 'article_id,language_code' })
  if (error) {
    throw error
  }
}

async function saveTags(articleId: string, tagIds: string[]): Promise<void> {
  const { error: del } = await supabase
    .from('article_tags')
    .delete()
    .eq('article_id', articleId)
  if (del) {
    throw del
  }
  if (tagIds.length === 0) {
    return
  }
  const rows = tagIds.map((tagId) => ({ article_id: articleId, tag_id: tagId }))
  const { error } = await supabase.from('article_tags').insert(rows)
  if (error) {
    throw error
  }
}

async function getArticleMediaIdsByRole(articleId: string, role: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('article_media')
    .select('media_id')
    .eq('article_id', articleId)
    .eq('role', role)
  if (error) {
    throw error
  }
  return ((data ?? []) as { media_id?: string }[])
    .map((row) => row.media_id)
    .filter((id): id is string => typeof id === 'string')
}

// Replace a single-role media association (article_media). Replacing an
// existing row in place avoids leaving a published article without its
// required media between two separate requests.
export async function setArticleMediaRole(
  articleId: string,
  role: 'cover' | 'video' | 'download',
  mediaId: string | null,
): Promise<void> {
  if (!mediaId) {
    const { error: del } = await supabase
      .from('article_media')
      .delete()
      .eq('article_id', articleId)
      .eq('role', role)
    if (del) {
      throw del
    }
    return
  }

  const existing = await getArticleMediaIdsByRole(articleId, role)
  if (existing.length === 1) {
    if (existing[0] === mediaId) {
      return
    }
    const { error } = await supabase
      .from('article_media')
      .update({ media_id: mediaId })
      .eq('article_id', articleId)
      .eq('role', role)
      .eq('media_id', existing[0])
    if (error) {
      throw error
    }
    return
  }

  const { error: del } = await supabase
    .from('article_media')
    .delete()
    .eq('article_id', articleId)
    .eq('role', role)
  if (del) {
    throw del
  }
  const { error: ins } = await supabase.from('article_media').insert({
    article_id: articleId,
    media_id: mediaId,
    role,
    sort_order: 0,
  })
  if (ins) {
    throw ins
  }
}

export async function setArticleGallery(
  articleId: string,
  mediaIds: string[],
): Promise<void> {
  const desired = Array.from(new Set(mediaIds))
  const existing = await getArticleMediaIdsByRole(articleId, 'gallery')

  const toInsert = desired.filter((id) => !existing.includes(id))
  if (toInsert.length > 0) {
    const rows = toInsert.map((mediaId) => ({
      article_id: articleId,
      media_id: mediaId,
      role: 'gallery',
      sort_order: desired.indexOf(mediaId),
    }))
    const { error: ins } = await supabase.from('article_media').insert(rows)
    if (ins) {
      throw ins
    }
  }

  for (const [index, mediaId] of desired.entries()) {
    if (!existing.includes(mediaId)) {
      continue
    }
    const { error } = await supabase
      .from('article_media')
      .update({ sort_order: index })
      .eq('article_id', articleId)
      .eq('media_id', mediaId)
      .eq('role', 'gallery')
    if (error) {
      throw error
    }
  }

  const toDelete = existing.filter((id) => !desired.includes(id))
  if (toDelete.length > 0) {
    const { error: del } = await supabase
      .from('article_media')
      .delete()
      .eq('article_id', articleId)
      .eq('role', 'gallery')
      .in('media_id', toDelete)
    if (del) {
      throw del
    }
  }
}

export async function setArticleCover(
  articleId: string,
  mediaId: string | null,
): Promise<void> {
  await setArticleMediaRole(articleId, 'cover', mediaId)
}

export async function createArticleDraft(
  input: ArticleEditorDraftInput,
): Promise<string> {
  if (!input.author_id) {
    throw new Error('must-select-author')
  }
  const { data, error } = await supabase
    .from('articles')
    .insert({
      status: 'draft',
      author_id: input.author_id,
      category_id: input.category_id,
      featured: input.featured,
      reading_time_minutes: input.reading_time_minutes,
      scheduled_for: input.scheduled_for,
      media_type: input.media_type,
      video_url: input.video_url,
      software_name: input.software_name,
      software_version: input.software_version,
      download_url: input.download_url,
      affiliate_link_id: input.affiliate_link_id,
      download_link_id: input.download_link_id,
    })
    .select('id')
    .single()
  if (error) {
    throw error
  }

  await saveTranslations(
    data.id,
    saveableTranslations(input.translations),
    input.removed_language_codes ?? [],
  )
  await saveTags(data.id, input.tag_ids)
  await setArticleCover(data.id, input.cover_media_id)
  await setArticleGallery(data.id, input.gallery_media_ids)
  await setArticleMediaRole(data.id, 'video', input.video_media_id)
  await setArticleMediaRole(data.id, 'download', input.download_media_id)
  return data.id
}

// Filter out translations that are not yet complete enough to persist
// (a translation row requires a non-empty title and slug).
export function saveableTranslations(
  translations: ArticleTranslationInput[],
): ArticleTranslationInput[] {
  return translations.filter(
    (t) => t.title.trim().length > 0 && t.slug.trim().length > 0,
  )
}

export async function updateArticleDraft(
  id: string,
  input: ArticleEditorDraftInput,
): Promise<void> {
  const { data: current, error: currentError } = await supabase
    .from('articles')
    .select('status, media_type')
    .eq('id', id)
    .maybeSingle()
  if (currentError) {
    throw currentError
  }
  const currentRow = current as { status?: string; media_type?: string | null } | null
  const publishedTypeSwitch =
    currentRow?.status === 'published' &&
    currentRow.media_type != null &&
    currentRow.media_type !== input.media_type

  // A published article cannot change media type in one client request. Move it
  // to draft first so every intermediate request is valid, then republish only
  // after the new media is saved and validated.
  if (publishedTypeSwitch) {
    const { error: unpublishError } = await supabase
      .from('articles')
      .update({ status: 'draft' })
      .eq('id', id)
    if (unpublishError) {
      throw unpublishError
    }
  }

  // Media relations are written first so a media-type switch removes the old
  // type's rows before the article row advertises the new type. The database
  // triggers then see a consistent final state on the article update.
  if (input.media_type === 'video') {
    await setArticleCover(id, null)
    await setArticleGallery(id, [])
  } else {
    await setArticleMediaRole(id, 'video', null)
  }

  const { error } = await supabase
    .from('articles')
    .update({
      author_id: input.author_id,
      category_id: input.category_id,
      featured: input.featured,
      reading_time_minutes: input.reading_time_minutes,
      scheduled_for: input.scheduled_for,
      media_type: input.media_type,
      video_url: input.video_url,
      software_name: input.software_name,
      software_version: input.software_version,
      download_url: input.download_url,
      affiliate_link_id: input.affiliate_link_id,
      download_link_id: input.download_link_id,
    })
    .eq('id', id)
  if (error) {
    throw error
  }

  if (input.media_type === 'video') {
    await setArticleMediaRole(id, 'video', input.video_media_id)
  } else {
    await setArticleCover(id, input.cover_media_id)
    await setArticleGallery(id, input.gallery_media_ids)
  }
  if (publishedTypeSwitch) {
    const { error: republishError } = await supabase
      .from('articles')
      .update({ status: 'published' })
      .eq('id', id)
    if (republishError) {
      throw republishError
    }
  }
  await setArticleMediaRole(id, 'download', input.download_media_id)
  await saveTranslations(
    id,
    saveableTranslations(input.translations),
    input.removed_language_codes ?? [],
  )
  await saveTags(id, input.tag_ids)
}

export async function publishArticle(id: string): Promise<void> {
  const { error } = await supabase
    .from('articles')
    .update({ status: 'published', scheduled_for: null })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function setArticleStatus(
  id: string,
  status: ArticleStatus,
): Promise<void> {
  const { error } = await supabase
    .from('articles')
    .update({ status })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function setArticlePinned(
  id: string,
  pinned: boolean,
  priority: number,
): Promise<void> {
  const { error } = await supabase.rpc('set_article_pinned', {
    p_article_id: id,
    p_pinned: pinned,
    p_priority: priority,
  })
  if (error) {
    throw error
  }
}

export async function deleteArticle(id: string): Promise<void> {
  const { error } = await supabase
    .from('articles')
    .delete()
    .eq('id', id)
  if (error) {
    throw error
  }
}

// ---- Audit (best-effort, intentionally non-blocking) -----------------------

export interface AuditInsert {
  actor_id: string | null
  action: string
  table_name: string
  row_id: string | null
  old_value?: Record<string, unknown> | null
  new_value?: Record<string, unknown> | null
}

export async function writeAdminAuditLog(entry: AuditInsert): Promise<void> {
  const { error } = await supabase.from('admin_audit_log').insert({
    actor_id: entry.actor_id,
    action: entry.action,
    table_name: entry.table_name,
    row_id: entry.row_id,
    old_value: entry.old_value ?? null,
    new_value: entry.new_value ?? null,
  })
  if (error) {
    // Best-effort: never let an audit failure block the core operation, but
    // keep the failure observable so an audit gap is not silently lost.
    if (import.meta.env.DEV) {
      console.warn('Audit log write failed', {
        action: entry.action,
        table: entry.table_name,
        error,
      })
    }
  }
}

// ============================================================================
// Taxonomy CRUD (Phase C) — Authors, Categories, Tags
// ============================================================================

export interface AdminLanguage {
  code: string
  native_name: string
  is_primary: boolean
  is_rtl: boolean
}

export interface AuthorTranslationInput {
  language_code: string
  display_name: string
  slug: string
  bio: string
  seo_title: string
  meta_description: string
}

export interface CategoryTranslationInput {
  language_code: string
  name: string
  slug: string
  description: string
  seo_title: string
  meta_description: string
}

export interface TagTranslationInput {
  language_code: string
  label: string
  slug: string
}

export interface AuthorSaveInput {
  slug: string
  translations: AuthorTranslationInput[]
}

export interface CategorySaveInput {
  slug: string
  parent_id: string | null
  sort_order: number
  translations: CategoryTranslationInput[]
}

export interface TagSaveInput {
  slug: string
  sort_order: number
  translations: TagTranslationInput[]
}

export interface AuthorForEdit {
  id: string
  slug: string
  is_active: boolean
  translations: AuthorTranslationInput[]
}

export interface CategoryForEdit {
  id: string
  slug: string | null
  parent_id: string | null
  sort_order: number
  is_active: boolean
  translations: CategoryTranslationInput[]
}

export interface TagForEdit {
  id: string
  slug: string
  sort_order: number
  is_active: boolean
  translations: TagTranslationInput[]
}

export async function getAdminLanguages(): Promise<AdminLanguage[]> {
  const rows = await getActiveLanguages()
  return rows.map((language) => ({
    code: language.code,
    native_name: language.native_name,
    is_primary: language.is_primary,
    is_rtl: language.is_rtl,
  }))
}

const authorEditSelect = `
  id,
  slug,
  is_active,
  author_translations (
    language_code, display_name, slug, bio, seo_title, meta_description
  )
`

export async function getAuthorForEdit(
  id: string,
): Promise<AuthorForEdit | null> {
  const { data, error } = await supabase
    .from('authors')
    .select(authorEditSelect)
    .eq('id', id)
    .maybeSingle()
  if (error) {
    throw error
  }
  if (!data) {
    return null
  }
  return {
    id: data.id,
    slug: data.slug,
    is_active: data.is_active,
    translations: (data.author_translations ?? []).map((t) => ({
      language_code: t.language_code,
      display_name: t.display_name,
      slug: t.slug,
      bio: t.bio ?? '',
      seo_title: t.seo_title ?? '',
      meta_description: t.meta_description ?? '',
    })),
  }
}

const categoryEditSelect = `
  id,
  slug,
  parent_id,
  sort_order,
  is_active,
  category_translations (
    language_code, name, slug, description, seo_title, meta_description
  )
`

export async function getCategoryForEdit(
  id: string,
): Promise<CategoryForEdit | null> {
  const { data, error } = await supabase
    .from('categories')
    .select(categoryEditSelect)
    .eq('id', id)
    .maybeSingle()
  if (error) {
    throw error
  }
  if (!data) {
    return null
  }
  return {
    id: data.id,
    slug: data.slug,
    parent_id: data.parent_id,
    sort_order: data.sort_order,
    is_active: data.is_active,
    translations: (data.category_translations ?? []).map((t) => ({
      language_code: t.language_code,
      name: t.name,
      slug: t.slug,
      description: t.description ?? '',
      seo_title: t.seo_title ?? '',
      meta_description: t.meta_description ?? '',
    })),
  }
}

const tagEditSelect = `
  id,
  slug,
  sort_order,
  is_active,
  tag_translations ( language_code, label, slug )
`

export async function getTagForEdit(id: string): Promise<TagForEdit | null> {
  const { data, error } = await supabase
    .from('tags')
    .select(tagEditSelect)
    .eq('id', id)
    .maybeSingle()
  if (error) {
    throw error
  }
  if (!data) {
    return null
  }
  return {
    id: data.id,
    slug: data.slug,
    sort_order: data.sort_order,
    is_active: data.is_active,
    translations: (data.tag_translations ?? []).map((t) => ({
      language_code: t.language_code,
      label: t.label,
      slug: t.slug,
    })),
  }
}

// ---- Shared translation persistence ---------------------------------------
//
// Keeps the complete translations, drops the rest, and upserts them. The
// `complete` predicate filters out rows that are not ready to persist (empty
// name/label + slug), mirroring the Article Editor's saveableTranslations.
// protectedCodes are excluded from the delete step — used to respect
// protect_author_ar_translation for active authors (0008).

interface TranslationRow {
  language_code: string
  slug: string
  [field: string]: unknown
}

async function applyTranslationChanges(args: {
  table: 'author_translations' | 'category_translations' | 'tag_translations'
  ownerKey: string
  ownerId: string
  rows: TranslationRow[]
  complete: (row: TranslationRow) => boolean
  protectedCodes?: string[]
}): Promise<void> {
  const kept = args.rows.filter(args.complete)
  const codes = kept.map((row) => row.language_code)

  // Allowlist validation so language codes passed to a server filter cannot
  // break out of it (defense-in-depth against filter/injection tampering).
  const LANGUAGE_CODE_RE = /^[a-z]{2,3}$/
  if (!codes.every((code) => LANGUAGE_CODE_RE.test(code))) {
    throw new Error('Invalid language code')
  }

  if (codes.length > 0) {
    let deleteQuery = supabase
      .from(args.table)
      .delete()
      .eq(args.ownerKey, args.ownerId)
      .notIn('language_code', codes)
    for (const code of args.protectedCodes ?? []) {
      deleteQuery = deleteQuery.not('language_code', 'eq', code)
    }
    const { error } = await deleteQuery
    if (error) {
      throw error
    }
  } else {
    const { error } = await supabase
      .from(args.table)
      .delete()
      .eq(args.ownerKey, args.ownerId)
    if (error) {
      throw error
    }
  }

  if (kept.length === 0) {
    return
  }

  const upsertRows = kept.map((row) => ({
    [args.ownerKey]: args.ownerId,
    ...row,
  }))
  const { error } = await supabase
    .from(args.table)
    .upsert(upsertRows, { onConflict: `${args.ownerKey},language_code` })
  if (error) {
    throw error
  }
}

const isAuthorComplete = (row: TranslationRow): boolean =>
  String(row.display_name ?? '').trim().length > 0 &&
  String(row.slug ?? '').trim().length > 0

const isCategoryComplete = (row: TranslationRow): boolean =>
  String(row.name ?? '').trim().length > 0 &&
  String(row.slug ?? '').trim().length > 0

const isTagComplete = (row: TranslationRow): boolean =>
  String(row.label ?? '').trim().length > 0 &&
  String(row.slug ?? '').trim().length > 0

// ---- Authors --------------------------------------------------------------

export async function saveAuthorTranslations(
  authorId: string,
  translations: AuthorTranslationInput[],
  protectedCodes: string[] = [],
): Promise<void> {
  await applyTranslationChanges({
    table: 'author_translations',
    ownerKey: 'author_id',
    ownerId: authorId,
    rows: translations.map((t) => ({
      language_code: t.language_code,
      display_name: t.display_name,
      slug: t.slug,
      bio: t.bio.trim() === '' ? null : t.bio,
      seo_title: t.seo_title.trim() === '' ? null : t.seo_title,
      meta_description:
        t.meta_description.trim() === '' ? null : t.meta_description,
    })),
    complete: isAuthorComplete,
    protectedCodes,
  })
}

export async function createAdminAuthor(input: AuthorSaveInput): Promise<string> {
  const { data, error } = await supabase
    .from('authors')
    .insert({ slug: input.slug, is_active: false })
    .select('id')
    .single()
  if (error) {
    throw error
  }
  await saveAuthorTranslations(data.id, input.translations)
  return data.id
}

export async function updateAdminAuthor(
  id: string,
  input: AuthorSaveInput,
): Promise<void> {
  const { data: current, error: getError } = await supabase
    .from('authors')
    .select('is_active')
    .eq('id', id)
    .maybeSingle()
  if (getError) {
    throw getError
  }
  const isActive = current?.is_active ?? false

  const { error } = await supabase.from('authors').update({ slug: input.slug }).eq('id', id)
  if (error) {
    throw error
  }
  await saveAuthorTranslations(id, input.translations, isActive ? [DEFAULT_LANGUAGE] : [])
}

export async function setAuthorActive(
  id: string,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('authors')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteAdminAuthor(id: string): Promise<void> {
  const { error } = await supabase.from('authors').delete().eq('id', id)
  if (error) {
    throw error
  }
}

// ---- Categories -----------------------------------------------------------

export async function saveCategoryTranslations(
  categoryId: string,
  translations: CategoryTranslationInput[],
): Promise<void> {
  await applyTranslationChanges({
    table: 'category_translations',
    ownerKey: 'category_id',
    ownerId: categoryId,
    rows: translations.map((t) => ({
      language_code: t.language_code,
      name: t.name,
      slug: t.slug,
      description: t.description.trim() === '' ? null : t.description,
      seo_title: t.seo_title.trim() === '' ? null : t.seo_title,
      meta_description:
        t.meta_description.trim() === '' ? null : t.meta_description,
    })),
    complete: isCategoryComplete,
  })
}

export async function createAdminCategory(
  input: CategorySaveInput,
): Promise<string> {
  const { data, error } = await supabase
    .from('categories')
    .insert({
      slug: input.slug.trim() === '' ? null : input.slug,
      parent_id: input.parent_id,
      sort_order: input.sort_order,
      is_active: false,
    })
    .select('id')
    .single()
  if (error) {
    throw error
  }
  await saveCategoryTranslations(data.id, input.translations)
  return data.id
}

export async function updateAdminCategory(
  id: string,
  input: CategorySaveInput,
): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .update({
      slug: input.slug.trim() === '' ? null : input.slug,
      parent_id: input.parent_id,
      sort_order: input.sort_order,
    })
    .eq('id', id)
  if (error) {
    throw error
  }
  await saveCategoryTranslations(id, input.translations)
}

export async function setCategoryActive(
  id: string,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteAdminCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) {
    throw error
  }
}

// ---- Tags -----------------------------------------------------------------

export async function saveTagTranslations(
  tagId: string,
  translations: TagTranslationInput[],
): Promise<void> {
  await applyTranslationChanges({
    table: 'tag_translations',
    ownerKey: 'tag_id',
    ownerId: tagId,
    rows: translations.map((t) => ({
      language_code: t.language_code,
      label: t.label,
      slug: t.slug,
    })),
    complete: isTagComplete,
  })
}

export async function createAdminTag(input: TagSaveInput): Promise<string> {
  const { data, error } = await supabase
    .from('tags')
    .insert({ slug: input.slug, sort_order: input.sort_order, is_active: false })
    .select('id')
    .single()
  if (error) {
    throw error
  }
  await saveTagTranslations(data.id, input.translations)
  return data.id
}

export async function updateAdminTag(
  id: string,
  input: TagSaveInput,
): Promise<void> {
  const { error } = await supabase
    .from('tags')
    .update({ slug: input.slug, sort_order: input.sort_order })
    .eq('id', id)
  if (error) {
    throw error
  }
  await saveTagTranslations(id, input.translations)
}

export async function setTagActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('tags')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteAdminTag(id: string): Promise<void> {
  const { error } = await supabase.from('tags').delete().eq('id', id)
  if (error) {
    throw error
  }
}

// Quick-create a tag straight from the article editor. Unlike createAdminTag
// (which forces an explicit activation step), this creates the tag ACTIVE so a
// just-created tag can be attached to a draft and shown publicly once the
// article publishes. The label/slug (slugified) are written for the language
// the editor is currently working in; other languages can be added later in
// Admin > Tags. Slugs are kept unique with a numeric suffix on collision.
export async function createEditorTag(
  label: string,
  languageCode: string,
): Promise<string> {
  const cleanLabel = label.trim()
  const base = slugify(cleanLabel) || 'tag'

  const { data: existing } = await supabase
    .from('tag_translations')
    .select('slug')
  const used = new Set(
    ((existing ?? []) as Array<{ slug: string }>).map((row) => row.slug),
  )
  let slug = base
  let counter = 2
  while (used.has(slug) && counter < 100) {
    slug = `${base}-${counter}`
    counter += 1
  }

  const { data, error } = await supabase
    .from('tags')
    .insert({ slug, sort_order: 0, is_active: true })
    .select('id')
    .single()
  if (error) {
    throw error
  }

  const { error: trError } = await supabase
    .from('tag_translations')
    .insert({ tag_id: data.id, language_code: languageCode, label: cleanLabel, slug })
  if (trError) {
    throw trError
  }
  return data.id
}

// ============================================================================
// Phase F — Users & Roles
// ============================================================================

export interface AdminRole {
  id: string
  name: string
  description: string | null
}

export type UserAccountStatus = 'confirmed' | 'pending' | 'banned'

export interface AdminUser {
  id: string
  display_name: string | null
  email: string | null
  avatar_url: string | null
  preferred_language: string | null
  created_at: string
  last_sign_in_at: string | null
  email_confirmed_at: string | null
  banned_until: string | null
  status: UserAccountStatus
  roles: AdminRole[]
  author: { id: string; slug: string; name: string | null } | null
}

export interface AdminAuthorLinkOption {
  id: string
  slug: string
  profile_id: string | null
  name: string | null
}

interface AdminUserRow {
  id: string
  display_name: string | null
  email: string | null
  avatar_url: string | null
  preferred_language: string | null
  created_at: string
  last_sign_in_at: string | null
  email_confirmed_at: string | null
  banned_until: string | null
  user_roles: {
    role_id: string
    roles: { id: string; name: string; description: string | null } | null
  }[]
  authors: {
    id: string
    slug: string
    author_translations: { language_code: string; display_name: string }[]
  }[]
}

export async function getAdminRoles(): Promise<AdminRole[]> {
  const { data, error } = await supabase
    .from('roles')
    .select('id, name, description')
    .order('name', { ascending: true })

  if (error) {
    throw error
  }

  return (data ?? []) as AdminRole[]
}

function deriveUserStatus(input: {
  email_confirmed_at: string | null
  banned_until: string | null
}): UserAccountStatus {
  if (
    input.banned_until != null &&
    new Date(input.banned_until).getTime() > Date.now()
  ) {
    return 'banned'
  }
  if (input.email_confirmed_at == null) {
    return 'pending'
  }
  return 'confirmed'
}

const adminUserSelect = `
  id,
  display_name,
  email,
  avatar_url,
  preferred_language,
  created_at,
  last_sign_in_at,
  email_confirmed_at,
  banned_until,
  user_roles!user_roles_user_id_fkey (
    role_id,
    roles ( id, name, description )
  ),
  authors ( id, slug, author_translations ( language_code, display_name ) )
`

function mapAdminUser(row: AdminUserRow): AdminUser {
  const authorRow = row.authors?.[0] ?? null
  return {
    id: row.id,
    display_name: row.display_name,
    email: row.email,
    avatar_url: row.avatar_url,
    preferred_language: row.preferred_language,
    created_at: row.created_at,
    last_sign_in_at: row.last_sign_in_at,
    email_confirmed_at: row.email_confirmed_at,
    banned_until: row.banned_until,
    status: deriveUserStatus(row),
    roles: (row.user_roles ?? [])
      .map((assignment) => assignment.roles)
      .filter((role): role is AdminRole => role != null),
    author: authorRow
      ? {
          id: authorRow.id,
          slug: authorRow.slug,
          name:
            authorRow.author_translations.find(
              (t) => t.language_code === DEFAULT_LANGUAGE,
            )?.display_name ?? null,
        }
      : null,
  }
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(adminUserSelect)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return ((data ?? []) as unknown as AdminUserRow[]).map(mapAdminUser)
}

export async function updateProfileFields(
  userId: string,
  fields: {
    display_name: string | null
    avatar_url: string | null
    preferred_language: string | null
  },
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: fields.display_name,
      avatar_url: fields.avatar_url,
      preferred_language: fields.preferred_language,
    })
    .eq('id', userId)
  if (error) {
    throw error
  }
}

export async function assignRole(
  userId: string,
  roleId: string,
  grantedBy: string | null,
): Promise<void> {
  const { error } = await supabase.from('user_roles').insert({
    user_id: userId,
    role_id: roleId,
    granted_by: grantedBy,
  })
  if (error) {
    throw error
  }
}

export async function removeRole(
  userId: string,
  roleId: string,
): Promise<void> {
  const { error } = await supabase
    .from('user_roles')
    .delete()
    .eq('user_id', userId)
    .eq('role_id', roleId)
  if (error) {
    throw error
  }
}

export async function getAdminAuthorLinkOptions(): Promise<AdminAuthorLinkOption[]> {
  const { data, error } = await supabase
    .from('authors')
    .select('id, slug, profile_id, author_translations ( language_code, display_name )')
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }
  return ((data ?? []) as {
    id: string
    slug: string
    profile_id: string | null
    author_translations: { language_code: string; display_name: string }[]
  }[]).map((row) => ({
    id: row.id,
    slug: row.slug,
    profile_id: row.profile_id,
    name:
      row.author_translations.find((t) => t.language_code === DEFAULT_LANGUAGE)
        ?.display_name ?? null,
  }))
}

export async function linkAuthor(
  authorId: string,
  profileId: string,
): Promise<void> {
  const { error } = await supabase
    .from('authors')
    .update({ profile_id: profileId })
    .eq('id', authorId)
  if (error) {
    throw error
  }
}

export async function unlinkAuthor(authorId: string): Promise<void> {
  const { error } = await supabase
    .from('authors')
    .update({ profile_id: null })
    .eq('id', authorId)
  if (error) {
    throw error
  }
}

// ============================================================================
// Phase G — Settings & Social Management
// ============================================================================

export interface SiteSettingsSaveInput {
  site_name: string
  tagline: string
  description: string
  default_language: string
  about_content: string
  contact_content: string
}

export type AdminSiteSettings = PublicSiteSettings

export interface AdminSocialLink {
  id: string
  platform: SocialPlatform
  url: string
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

const settingsReadSelect =
  'site_name, tagline, description, default_language, logo_path, logo_dark_path, about_content, contact_content'

export async function getAdminSiteSettings(): Promise<AdminSiteSettings | null> {
  const { data, error } = await supabase
    .from('site_settings')
    .select(settingsReadSelect)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return null
    }
    throw error
  }
  return data as AdminSiteSettings
}

export async function saveSiteSettings(
  input: SiteSettingsSaveInput,
): Promise<void> {
  const { error } = await supabase
    .from('site_settings')
    .update({
      site_name: input.site_name.trim(),
      tagline: input.tagline.trim() === '' ? null : input.tagline.trim(),
      description:
        input.description.trim() === '' ? null : input.description.trim(),
      default_language: input.default_language.trim(),
      about_content:
        input.about_content.trim() === '' ? null : input.about_content.trim(),
      contact_content:
        input.contact_content.trim() === '' ? null : input.contact_content.trim(),
    })
    .eq('id', true)
  if (error) {
    throw error
  }
}

const socialLinkSelect = `
  id,
  platform,
  url,
  is_active,
  sort_order,
  created_at,
  updated_at
`

export async function getAdminSocialLinks(): Promise<AdminSocialLink[]> {
  const { data, error } = await supabase
    .from('social_links')
    .select(socialLinkSelect)
    .order('sort_order', { ascending: true })

  if (error) {
    throw error
  }
  return (data ?? []) as AdminSocialLink[]
}

export interface SocialLinkSaveInput {
  platform: SocialPlatform
  url: string
  sort_order: number
  is_active: boolean
}

export async function createAdminSocialLink(
  input: SocialLinkSaveInput,
): Promise<string> {
  const { data, error } = await supabase
    .from('social_links')
    .insert({
      platform: input.platform,
      url: input.url,
      sort_order: input.sort_order,
      is_active: input.is_active,
    })
    .select('id')
    .single()
  if (error) {
    throw error
  }
  return data.id
}

export async function updateAdminSocialLink(
  id: string,
  input: SocialLinkSaveInput,
): Promise<void> {
  const { error } = await supabase
    .from('social_links')
    .update({
      platform: input.platform,
      url: input.url,
      sort_order: input.sort_order,
      is_active: input.is_active,
    })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function setSocialLinkActive(
  id: string,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('social_links')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteAdminSocialLink(id: string): Promise<void> {
  const { error } = await supabase.from('social_links').delete().eq('id', id)
  if (error) {
    throw error
  }
}

// Safe web URL validation: only http/https allowed, which blocks unsafe
// schemes such as javascript: or data:.
export function isValidWebUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export const SOCIAL_PLATFORMS: { value: SocialPlatform; label: string }[] = [
  { value: 'facebook', label: 'فيسبوك' },
  { value: 'instagram', label: 'انستغرام' },
  { value: 'tiktok', label: 'تيك توك' },
  { value: 'youtube', label: 'يوتيوب' },
  { value: 'telegram', label: 'تيليغرام' },
  { value: 'threads', label: 'ثريدز' },
  { value: 'x', label: 'إكس (X)' },
  { value: 'whatsapp', label: 'واتساب' },
  { value: 'discord', label: 'ديسكورد' },
  { value: 'github', label: 'غيت هاب' },
  { value: 'linkedin', label: 'لينكد إن' },
  { value: 'viber', label: 'فايبر' },
  { value: '1tik', label: '1Tik' },
  { value: 'wesh', label: 'WESH' },
  { value: 'snapchat', label: 'سناب شات' },
  { value: 'reddit', label: 'ريديت' },
  { value: 'vk', label: 'في كيه (VK)' },
  { value: 'okru', label: 'أودنوكلاسنيكي (OK.ru)' },
  { value: 'weibo', label: 'ويبو (Weibo)' },
  { value: 'rednote', label: 'ريد نوت (RedNote)' },
  { value: 'imo', label: 'آيمو (imo)' },
  { value: 'bluesky', label: 'بلوسكاي (Bluesky)' },
  { value: 'linktree', label: 'لينكتري (Linktree)' },
]

// ============================================================================
// Newsletter subscribers (admin)
// ============================================================================

export type AdminNewsletterSubscriber = {
  id: string
  email: string
  is_active: boolean
  subscribed_at: string
  updated_at: string
  unsubscribed_at: string | null
}

const newsletterSubscriberSelect =
  'id, email, is_active, subscribed_at, updated_at, unsubscribed_at'

export async function getAdminNewsletterSubscribers(
  search?: string,
): Promise<AdminNewsletterSubscriber[]> {
  const query = search && search.trim() !== ''
    ? supabase
        .from('newsletter_subscribers')
        .select(newsletterSubscriberSelect)
        .ilike('email', `%${search.trim()}%`)
        .order('subscribed_at', { ascending: false })
    : supabase
        .from('newsletter_subscribers')
        .select(newsletterSubscriberSelect)
        .order('subscribed_at', { ascending: false })

  const { data, error } = await query
  if (error) {
    throw error
  }
  return (data ?? []) as AdminNewsletterSubscriber[]
}

export async function setNewsletterSubscriberActive(
  id: string,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('newsletter_subscribers')
    .update({
      is_active: isActive,
      unsubscribed_at: isActive ? null : new Date().toISOString(),
    })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteNewsletterSubscriber(id: string): Promise<void> {
  const { error } = await supabase
    .from('newsletter_subscribers')
    .delete()
    .eq('id', id)
  if (error) {
    throw error
  }
}

// ============================================================================
// Newsletter campaigns (admin)
// ============================================================================

export type NewsletterCampaignStatus =
  | 'draft'
  | 'sending'
  | 'partial'
  | 'sent'
  | 'failed'

export interface AdminNewsletterCampaign {
  id: string
  subject: string
  status: NewsletterCampaignStatus
  created_by: string | null
  recipient_count: number
  sent_count: number
  failed_count: number
  created_at: string
  updated_at: string
  sent_at: string | null
}

export interface AdminNewsletterCampaignDetail extends AdminNewsletterCampaign {
  html_content: string
  text_content: string | null
}

export interface NewsletterCampaignInput {
  subject: string
  html_content: string
  text_content: string | null
}

const newsletterCampaignSelect =
  'id, subject, status, created_by, recipient_count, sent_count, failed_count, created_at, updated_at, sent_at'

export async function getAdminNewsletterCampaigns(): Promise<AdminNewsletterCampaign[]> {
  const { data, error } = await supabase
    .from('newsletter_campaigns')
    .select(newsletterCampaignSelect)
    .order('created_at', { ascending: false })
  if (error) {
    throw error
  }
  return (data ?? []) as AdminNewsletterCampaign[]
}

export async function getAdminNewsletterCampaign(
  id: string,
): Promise<AdminNewsletterCampaignDetail | null> {
  const { data, error } = await supabase
    .from('newsletter_campaigns')
    .select(`${newsletterCampaignSelect}, html_content, text_content`)
    .eq('id', id)
    .maybeSingle()
  if (error) {
    throw error
  }
  return (data as AdminNewsletterCampaignDetail | null) ?? null
}

export async function createNewsletterCampaign(
  input: NewsletterCampaignInput,
): Promise<string> {
  const { data, error } = await supabase
    .from('newsletter_campaigns')
    .insert({
      subject: input.subject,
      html_content: input.html_content,
      text_content: input.text_content,
    })
    .select('id')
    .single()
  if (error) {
    throw error
  }
  return (data as { id: string }).id
}

export async function updateNewsletterCampaign(
  id: string,
  input: NewsletterCampaignInput,
): Promise<void> {
  const { error } = await supabase
    .from('newsletter_campaigns')
    .update({
      subject: input.subject,
      html_content: input.html_content,
      text_content: input.text_content,
    })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteNewsletterCampaign(id: string): Promise<void> {
  const { error } = await supabase
    .from('newsletter_campaigns')
    .delete()
    .eq('id', id)
  if (error) {
    throw error
  }
}

// Page size for loading the delivery log (matches the send-newsletter
// subscriber page size). The max is a runaway guard: a campaign cannot
// realistically exceed it, but the bound guarantees the paging loop terminates
// even if the server never returns a short page.
const DELIVERY_LOG_PAGE_SIZE = 500
const DELIVERY_LOG_MAX_ROWS = 100_000

export interface AdminNewsletterDeliveryRow {
  id: string
  subscriber_id: string | null
  email: string
  status: 'queued' | 'sent' | 'failed'
  provider_message_id: string | null
  error_text: string | null
  attempted_at: string
  sent_at: string | null
  is_test: boolean
}

export async function getAdminNewsletterDeliveryRows(
  campaignId: string,
): Promise<AdminNewsletterDeliveryRow[]> {
  // A campaign can log one row per recipient per attempt (up to 100 recipients
  // per batch, several batches, up to 3 attempts), so the log can exceed one
  // PostgREST response. Fetch every page explicitly — otherwise the server's
  // default row cap would silently truncate the list and undercount the
  // derived unique-recipient statistics.
  //
  // Ordering matches the previous ascending attempted_at, with id appended as a
  // deterministic unique tie-breaker (id is the primary key) so rows shared by
  // the same timestamp can never be skipped or duplicated across page
  // boundaries. Mirrors loadEligibleSubscribers in the send-newsletter function.
  const rows: AdminNewsletterDeliveryRow[] = []

  for (let from = 0; ; from += DELIVERY_LOG_PAGE_SIZE) {
    const to = from + DELIVERY_LOG_PAGE_SIZE - 1
    const { data, error } = await supabase
      .from('newsletter_delivery_log')
      .select(
        'id, subscriber_id, email, status, provider_message_id, error_text, attempted_at, sent_at, is_test',
      )
      .eq('campaign_id', campaignId)
      .order('attempted_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)

    if (error) {
      throw error
    }

    const page = (data ?? []) as AdminNewsletterDeliveryRow[]
    for (const row of page) {
      rows.push(row)
    }

    // A short page means this was the final page. The guard also bounds the
    // loop so a misbehaving server that always returns a full page can never
    // spin forever.
    if (page.length < DELIVERY_LOG_PAGE_SIZE) {
      break
    }
    if (rows.length >= DELIVERY_LOG_MAX_ROWS) {
      break
    }
  }

  return rows
}

// ---------------------------------------------------------------------------
// Derived delivery statistics (unique recipients vs. attempts)
//
// The stored campaign counters (recipient_count / sent_count / failed_count)
// accumulate across every send invocation, so a retry counts the same person
// again — they are *attempt* totals, not unique-recipient totals.
//
// The delivery log is the system of record for what was actually attempted, so
// unique-recipient statistics are derived here instead. Identity is the logged
// subscriber_id; when the subscriber row was deleted the FK is set to NULL
// (0062: ON DELETE SET NULL) and the stored notification email is the only
// remaining identity, so it is used as the fallback key.
//
// Only non-test rows count: a test send never targets the subscriber list.
// ---------------------------------------------------------------------------

export interface CampaignDeliverySummary {
  /** Distinct real recipients that appear at least once in the log. */
  uniqueRecipients: number
  /** Distinct recipients with at least one successful ('sent') delivery. */
  delivered: number
  /** Distinct recipients never delivered but with at least one failure. */
  failed: number
  /** Distinct recipients still only 'queued' (never sent or failed). */
  queued: number
  /** Total delivery-log rows (one per attempt), test rows excluded. */
  attempts: number
}

function deliveryIdentityKey(row: AdminNewsletterDeliveryRow): string {
  if (typeof row.subscriber_id === 'string' && row.subscriber_id.length > 0) {
    return `id:${row.subscriber_id}`
  }
  return `email:${row.email.trim().toLowerCase()}`
}

export function summarizeCampaignDeliveries(
  rows: AdminNewsletterDeliveryRow[] | null | undefined,
): CampaignDeliverySummary {
  const list = Array.isArray(rows) ? rows : []
  const statusesByIdentity = new Map<string, Set<string>>()
  let attempts = 0

  for (const row of list) {
    if (row.is_test) continue
    attempts += 1
    const key = deliveryIdentityKey(row)
    const seen = statusesByIdentity.get(key) ?? new Set<string>()
    seen.add(row.status)
    statusesByIdentity.set(key, seen)
  }

  let delivered = 0
  let failed = 0
  let queued = 0
  for (const statuses of statusesByIdentity.values()) {
    if (statuses.has('sent')) {
      delivered += 1
    } else if (statuses.has('failed')) {
      failed += 1
    } else {
      queued += 1
    }
  }

  return {
    uniqueRecipients: statusesByIdentity.size,
    delivered,
    failed,
    queued,
    attempts,
  }
}

export async function getAdminActiveNewsletterSubscriberCount(): Promise<number> {
  const { count, error } = await supabase
    .from('newsletter_subscribers')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true)
    .is('unsubscribed_at', null)
  if (error) {
    throw error
  }
  return count ?? 0
}

export interface SendNewsletterCampaignResult {
  ok: boolean
  campaign_id: string | null
  recipients: number
  sent: number
  failed: number
  failures: string[]
  test_override: boolean
  /** Recipients still pending after this batch (batching/partial support). */
  remaining?: number
  /** Resting campaign status after this invocation: sent | failed | partial. */
  status?: string
}

// Invokes the send-newsletter Edge Function with the caller's own session
// token — the webhook secret never leaves Supabase secrets. With test = true
// only the server-configured test address receives a message and the campaign
// is untouched; otherwise it is the real send (draft -> sending -> sent).
export async function sendNewsletterCampaign(
  campaignId: string,
  accessToken: string,
  test = false,
): Promise<SendNewsletterCampaignResult> {
  const { data, error } = await supabase.functions.invoke('send-newsletter', {
    headers: { Authorization: `Bearer ${accessToken}` },
    body: { campaign_id: campaignId, test_mode: test },
  })
  if (error) {
    throw await toSendError(error)
  }
  return data as SendNewsletterCampaignResult
}

async function toSendError(error: unknown): Promise<Error> {
  // @supabase/functions-js surfaces non-2xx responses as FunctionsHttpError
  // whose `context` is the raw Response; duck-type so no extra import is
  // needed. The Edge Function body is always { error: string }.
  const candidate = error as { context?: { json?: () => Promise<unknown> } }
  if (typeof candidate.context?.json === 'function') {
    try {
      const payload = (await candidate.context.json()) as { error?: string }
      if (typeof payload.error === 'string' && payload.error.trim() !== '') {
        return new Error(payload.error)
      }
    } catch {
      // fall through to the original error below
    }
  }
  if (error instanceof Error) {
    return error
  }
  return new Error('Failed to reach the newsletter function.')
}

// ============================================================================
// Affiliate (Phase 1) — Programs, Links, Clicks
// ============================================================================

export type AffiliateStatus = 'active' | 'paused' | 'archived'
export type AffiliateProgramType = 'affiliate' | 'referral' | 'cpa'

export interface AdminAffiliateProgram {
  id: string
  name: string
  network: string | null
  type: AffiliateProgramType
  status: AffiliateStatus
  website_url: string
  description: string | null
  notes: string | null
  created_at: string
  updated_at: string
  links_count: number
}

export interface AdminAffiliateLink {
  id: string
  program_id: string
  program_name: string | null
  name: string
  slug: string
  destination_url: string
  status: AffiliateStatus
  created_at: string
  updated_at: string
  clicks_count: number
}

export interface AffiliateProgramInput {
  name: string
  network: string | null
  type: AffiliateProgramType
  status: AffiliateStatus
  website_url: string
  description: string | null
  notes: string | null
}

export interface AffiliateLinkInput {
  program_id: string
  name: string
  slug: string
  destination_url: string
  status: AffiliateStatus
}

export interface AdminAffiliateClick {
  id: string
  affiliate_link_id: string
  article_id: string | null
  created_at: string
  link_name: string | null
  link_slug: string | null
  program_name: string | null
  article_title: string | null
}

export interface AffiliateClickStats {
  total: number
  byLink: { linkId: string; linkName: string; count: number }[]
  byProgram: { programId: string; programName: string; count: number }[]
  byArticle: { articleId: string; articleTitle: string; count: number }[]
}

export function isValidAffiliateDestinationUrl(value: string): boolean {
  // Affiliate destinations must use HTTPS. This blocks javascript:, data:,
  // vbscript: and any other non-web scheme.
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function toProgramInput(data: {
  name: string
  network: string | null
  type: string
  status: string
  website_url: string
  description: string | null
  notes: string | null
}): AffiliateProgramInput {
  return {
    name: data.name,
    network: data.network ?? null,
    type: data.type as AffiliateProgramType,
    status: data.status as AffiliateStatus,
    website_url: data.website_url,
    description: data.description ?? null,
    notes: data.notes ?? null,
  }
}

export async function getAdminAffiliatePrograms(): Promise<AdminAffiliateProgram[]> {
  const { data, error } = await supabase
    .from('affiliate_programs')
    .select(
      `id, name, network, type, status, website_url, description, notes, created_at, updated_at,
       affiliate_links ( id )`,
    )
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => {
    const links = (row.affiliate_links as { id: string }[] | undefined) ?? []
    return {
      id: row.id,
      name: row.name,
      network: row.network ?? null,
      type: row.type,
      status: row.status,
      website_url: row.website_url,
      description: row.description ?? null,
      notes: row.notes ?? null,
      created_at: row.created_at,
      updated_at: row.updated_at,
      links_count: links.length,
    }
  })
}

export async function createAdminAffiliateProgram(
  input: AffiliateProgramInput,
): Promise<string> {
  if (!isValidAffiliateDestinationUrl(input.website_url)) {
    throw new Error('invalid-website-url')
  }
  const { data, error } = await supabase
    .from('affiliate_programs')
    .insert(toProgramInput(input))
    .select('id')
    .single()
  if (error) {
    throw error
  }
  return data.id
}

export async function updateAdminAffiliateProgram(
  id: string,
  input: AffiliateProgramInput,
): Promise<void> {
  if (!isValidAffiliateDestinationUrl(input.website_url)) {
    throw new Error('invalid-website-url')
  }
  const { error } = await supabase
    .from('affiliate_programs')
    .update(toProgramInput(input))
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function setAffiliateProgramStatus(
  id: string,
  status: AffiliateStatus,
): Promise<void> {
  const { error } = await supabase
    .from('affiliate_programs')
    .update({ status })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteAdminAffiliateProgram(id: string): Promise<void> {
  const { error } = await supabase
    .from('affiliate_programs')
    .delete()
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function getAdminAffiliateLinks(): Promise<AdminAffiliateLink[]> {
  const { data, error } = await supabase
    .from('affiliate_links')
    .select(
      `id, program_id, name, slug, destination_url, status, created_at, updated_at,
       affiliate_programs ( name ),
       affiliate_clicks ( id )`,
    )
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => {
    const clicks = (row.affiliate_clicks as { id: string }[] | undefined) ?? []
    return {
      id: row.id,
      program_id: row.program_id,
      program_name:
        ((row.affiliate_programs as { name?: string } | null)?.name ?? null) as
          | string
          | null,
      name: row.name,
      slug: row.slug,
      destination_url: row.destination_url,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      clicks_count: clicks.length,
    }
  })
}

export async function createAdminAffiliateLink(
  input: AffiliateLinkInput,
): Promise<string> {
  if (!isValidAffiliateDestinationUrl(input.destination_url)) {
    throw new Error('invalid-destination-url')
  }
  const { data, error } = await supabase
    .from('affiliate_links')
    .insert({
      program_id: input.program_id,
      name: input.name,
      slug: input.slug,
      destination_url: input.destination_url,
      status: input.status,
    })
    .select('id')
    .single()
  if (error) {
    throw error
  }
  return data.id
}

export async function updateAdminAffiliateLink(
  id: string,
  input: AffiliateLinkInput,
): Promise<void> {
  if (!isValidAffiliateDestinationUrl(input.destination_url)) {
    throw new Error('invalid-destination-url')
  }
  const { error } = await supabase
    .from('affiliate_links')
    .update({
      program_id: input.program_id,
      name: input.name,
      slug: input.slug,
      destination_url: input.destination_url,
      status: input.status,
    })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function setAffiliateLinkStatus(
  id: string,
  status: AffiliateStatus,
): Promise<void> {
  const { error } = await supabase
    .from('affiliate_links')
    .update({ status })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteAdminAffiliateLink(id: string): Promise<void> {
  const { error } = await supabase
    .from('affiliate_links')
    .delete()
    .eq('id', id)
  if (error) {
    throw error
  }
}

// Active affiliate links for the article editor picker (Phase 1: one link per
// article, so only the fields needed for the select are returned).
export interface EditorAffiliateLinkOption {
  id: string
  name: string
  slug: string
  program_name: string | null
}

export async function getEditorAffiliateLinks(): Promise<EditorAffiliateLinkOption[]> {
  const { data, error } = await supabase
    .from('affiliate_links')
    .select('id, name, slug, affiliate_programs ( name )')
    .eq('status', 'active')
    .order('name', { ascending: true })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    program_name:
      ((row.affiliate_programs as { name?: string } | null)?.name ?? null) as
        | string
        | null,
  }))
}

const affiliateClickSelect = `
  id, affiliate_link_id, article_id, created_at,
  affiliate_links ( name, slug, affiliate_programs ( name ) ),
  articles ( article_translations ( language_code, title ) )
`

export async function getAdminAffiliateClicks(
  limit = 200,
): Promise<AdminAffiliateClick[]> {
  const { data, error } = await supabase
    .from('affiliate_clicks')
    .select(affiliateClickSelect)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => {
    const link = (row.affiliate_links as {
      name?: string
      slug?: string
      affiliate_programs?: { name?: string } | null
    } | null)
    const article = (row.articles as {
      article_translations?: { language_code: string; title: string }[]
    } | null)
const sourceTitle =
      article?.article_translations?.find((t) => t.language_code === DEFAULT_LANGUAGE)?.title ??
      ''
    return {
      id: row.id,
      affiliate_link_id: row.affiliate_link_id,
      article_id: row.article_id ?? null,
      created_at: row.created_at,
      link_name: link?.name ?? null,
      link_slug: link?.slug ?? null,
      program_name: link?.affiliate_programs?.name ?? null,
      article_title: article && sourceTitle ? sourceTitle : null,
    }
  })
}

export async function getAffiliateClickStats(
  clicks: AdminAffiliateClick[],
): Promise<AffiliateClickStats> {
  const byLink = new Map<string, { linkName: string; count: number }>()
  const byProgram = new Map<string, { programName: string; count: number }>()
  const byArticle = new Map<string, { articleTitle: string; count: number }>()

  for (const click of clicks) {
    const linkKey = click.affiliate_link_id
    const linkEntry = byLink.get(linkKey) ?? {
      linkName: click.link_name ?? click.link_slug ?? linkKey,
      count: 0,
    }
    linkEntry.count += 1
    byLink.set(linkKey, linkEntry)

    const programKey = click.program_name ?? '—'
    const programEntry = byProgram.get(programKey) ?? {
      programName: click.program_name ?? 'بدون برنامج',
      count: 0,
    }
    programEntry.count += 1
    byProgram.set(programKey, programEntry)

    const articleKey = click.article_id ?? ''
    const articleEntry = byArticle.get(articleKey) ?? {
      articleTitle: click.article_title ?? 'بدون مقال',
      count: 0,
    }
    articleEntry.count += 1
    byArticle.set(articleKey, articleEntry)
  }

  return {
    total: clicks.length,
    byLink: [...byLink.entries()].map(([linkId, e]) => ({
      linkId,
      linkName: e.linkName,
      count: e.count,
    })),
    byProgram: [...byProgram.entries()].map(([programId, e]) => ({
      programId,
      programName: e.programName,
      count: e.count,
    })),
    byArticle: [...byArticle.entries()].map(([articleId, e]) => ({
      articleId,
      articleTitle: e.articleTitle,
      count: e.count,
    })),
  }
}

// Download redirect (0054) — Links, Clicks
// ============================================================================

export type DownloadStatus = 'active' | 'paused' | 'archived'

export interface AdminDownloadLink {
  id: string
  name: string
  slug: string
  destination_url: string
  status: DownloadStatus
  notes: string | null
  created_at: string
  updated_at: string
  clicks_count: number
  articles_count: number
}

export interface DownloadLinkInput {
  name: string
  slug: string
  destination_url: string
  status: DownloadStatus
  notes: string | null
}

export interface AdminDownloadClick {
  id: string
  download_link_id: string
  article_id: string | null
  created_at: string
  link_name: string | null
  link_slug: string | null
  article_title: string | null
}

export interface DownloadClickStats {
  total: number
  byLink: { linkId: string; linkName: string; count: number }[]
  byArticle: { articleId: string; articleTitle: string; count: number }[]
  daily: { day: string; count: number }[]
}

export function isValidDownloadDestinationUrl(value: string): boolean {
  // Download destinations must use HTTPS. This blocks javascript:, data:,
  // vbscript: and any other non-web scheme.
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export async function getAdminDownloadLinks(): Promise<AdminDownloadLink[]> {
  const { data, error } = await supabase
    .from('download_links')
    .select(
      `id, name, slug, destination_url, status, notes, created_at, updated_at,
       download_clicks ( id ),
       articles ( id )`,
    )
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => {
    const clicks = (row.download_clicks as { id: string }[] | undefined) ?? []
    const articles = (row.articles as { id: string }[] | undefined) ?? []
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      destination_url: row.destination_url,
      status: row.status,
      notes: row.notes ?? null,
      created_at: row.created_at,
      updated_at: row.updated_at,
      clicks_count: clicks.length,
      articles_count: articles.length,
    }
  })
}

export async function createAdminDownloadLink(
  input: DownloadLinkInput,
): Promise<string> {
  if (!isValidDownloadDestinationUrl(input.destination_url)) {
    throw new Error('invalid-destination-url')
  }
  const { data, error } = await supabase
    .from('download_links')
    .insert({
      name: input.name,
      slug: input.slug,
      destination_url: input.destination_url,
      status: input.status,
      notes: input.notes,
    })
    .select('id')
    .single()
  if (error) {
    throw error
  }
  return data.id
}

export async function updateAdminDownloadLink(
  id: string,
  input: DownloadLinkInput,
): Promise<void> {
  if (!isValidDownloadDestinationUrl(input.destination_url)) {
    throw new Error('invalid-destination-url')
  }
  const { error } = await supabase
    .from('download_links')
    .update({
      name: input.name,
      slug: input.slug,
      destination_url: input.destination_url,
      status: input.status,
      notes: input.notes,
    })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function setDownloadLinkStatus(
  id: string,
  status: DownloadStatus,
): Promise<void> {
  const { error } = await supabase
    .from('download_links')
    .update({ status })
    .eq('id', id)
  if (error) {
    throw error
  }
}

export async function deleteAdminDownloadLink(id: string): Promise<void> {
  const { error } = await supabase
    .from('download_links')
    .delete()
    .eq('id', id)
  if (error) {
    throw error
  }
}

// Active download links for the article editor picker (one link per article,
// so only the fields needed for the select are returned).
export interface EditorDownloadLinkOption {
  id: string
  name: string
  slug: string
}

export async function getEditorDownloadLinks(): Promise<EditorDownloadLinkOption[]> {
  const { data, error } = await supabase
    .from('download_links')
    .select('id, name, slug')
    .eq('status', 'active')
    .order('name', { ascending: true })

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
  }))
}

const downloadClickSelect = `
  id, download_link_id, article_id, created_at,
  download_links ( name, slug ),
  articles ( article_translations ( language_code, title ) )
`

export async function getAdminDownloadClicks(
  limit = 200,
): Promise<AdminDownloadClick[]> {
  const { data, error } = await supabase
    .from('download_clicks')
    .select(downloadClickSelect)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw error
  }
  return (data ?? []).map((row) => {
    const link = (row.download_links as {
      name?: string
      slug?: string
    } | null)
    const article = (row.articles as {
      article_translations?: { language_code: string; title: string }[]
    } | null)
const sourceTitle =
      article?.article_translations?.find((t) => t.language_code === DEFAULT_LANGUAGE)?.title ??
      ''
    return {
      id: row.id,
      download_link_id: row.download_link_id,
      article_id: row.article_id ?? null,
      created_at: row.created_at,
      link_name: link?.name ?? null,
      link_slug: link?.slug ?? null,
      article_title: article && sourceTitle ? sourceTitle : null,
    }
  })
}

export async function getDownloadClickStats(
  clicks: AdminDownloadClick[],
): Promise<DownloadClickStats> {
  const byLink = new Map<string, { linkName: string; count: number }>()
  const byArticle = new Map<string, { articleTitle: string; count: number }>()
  const byDay = new Map<string, number>()

  for (const click of clicks) {
    const linkKey = click.download_link_id
    const linkEntry = byLink.get(linkKey) ?? {
      linkName: click.link_name ?? click.link_slug ?? linkKey,
      count: 0,
    }
    linkEntry.count += 1
    byLink.set(linkKey, linkEntry)

    const articleKey = click.article_id ?? ''
    const articleEntry = byArticle.get(articleKey) ?? {
      articleTitle: click.article_title ?? 'بدون مقال',
      count: 0,
    }
    articleEntry.count += 1
    byArticle.set(articleKey, articleEntry)

    const day = click.created_at.slice(0, 10)
    if (day) {
      byDay.set(day, (byDay.get(day) ?? 0) + 1)
    }
  }

  return {
    total: clicks.length,
    byLink: [...byLink.entries()].map(([linkId, e]) => ({
      linkId,
      linkName: e.linkName,
      count: e.count,
    })),
    byArticle: [...byArticle.entries()].map(([articleId, e]) => ({
      articleId,
      articleTitle: e.articleTitle,
      count: e.count,
    })),
    daily: [...byDay.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 30)
      .map(([day, count]) => ({ day, count })),
  }
}

