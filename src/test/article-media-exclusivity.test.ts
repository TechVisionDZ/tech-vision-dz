import { describe, expect, it } from 'vitest'
import migration from '../../supabase/migrations/0091_exclusive_article_media.sql?raw'
import {
  hasImageMedia,
  hasVideoMedia,
  mediaPatchForType,
  validateArticleMediaSelection,
  type ArticleMediaType,
} from '../admin/components/ArticleEditor/mediaRules'
import type { EditorFormState } from '../admin/components/ArticleEditor/types'

function form(overrides: Partial<EditorFormState> = {}): EditorFormState {
  return {
    authorId: 'author-1',
    categoryId: '',
    featured: false,
    readingTimeMinutes: '',
    scheduledFor: '',
    translations: [],
    tagIds: [],
    mediaType: 'image',
    coverMediaId: '',
    galleryMediaIds: [],
    videoUrl: '',
    videoMediaId: '',
    softwareName: '',
    softwareVersion: '',
    downloadUrl: '',
    downloadMediaId: '',
    affiliateLinkId: '',
    downloadLinkId: '',
    ...overrides,
  }
}

describe('0091 exclusive article media migration', () => {
  it('adds an explicit image/video mode without backfilling legacy rows', () => {
    expect(migration).toMatch(/add column if not exists media_type text check/)
    expect(migration).toContain("media_type in ('image', 'video')")
    expect(migration).toContain('NULL means an untouched legacy article')
    expect(migration).not.toMatch(/update public\.articles set media_type/i)
    expect(migration).not.toMatch(/delete from public\.article_media/i)
  })

  it('validates article writes for create, draft update and publish', () => {
    expect(migration).toContain(
      'before insert or update of media_type, video_url, status',
    )
    expect(migration).toContain('on public.articles')
    expect(migration).toContain('IMAGE_ARTICLE_CANNOT_HAVE_VIDEO_URL')
    expect(migration).toContain('IMAGE_ARTICLE_CANNOT_HAVE_VIDEO')
    expect(migration).toContain('VIDEO_ARTICLE_CANNOT_HAVE_IMAGES')
    expect(migration).toContain('VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO')
    expect(migration).not.toContain('VIDEO_ARTICLE_REQUIRES_VIDEO')
  })

  it('validates every media attach or replace through article_media', () => {
    expect(migration).toContain('before insert or update of role, media_id')
    expect(migration).toContain('on public.article_media')
    expect(migration).toContain("new.role in ('cover', 'inline', 'gallery')")
    expect(migration).toContain("new.role = 'video'")
    expect(migration).toContain('IMAGE_ROLE_REQUIRES_IMAGE_MEDIA')
    expect(migration).toContain('VIDEO_ROLE_REQUIRES_VIDEO_MEDIA')
  })

  it('keeps legacy articles readable and untouched until explicitly saved', () => {
    expect(migration).toContain('if v_media_type is null then')
    expect(migration).toContain('if new.status = \'published\' then')
    expect(migration).toContain('ARTICLE_MEDIA_TYPE_REQUIRED')
    expect(migration).toContain('download and attachment remain untouched')
  })

  it('does not redefine the public article RPC contract', () => {
    expect(migration).not.toContain('get_published_article_by_slug')
  })

  it('does not grant the validation functions to client roles', () => {
    expect(migration).toMatch(
      /revoke all on function public\.validate_article_media_type\(\) from public/,
    )
    expect(migration).toMatch(
      /revoke all on function public\.validate_article_media_role\(\) from public/,
    )
    expect(migration).not.toMatch(/grant execute .*validate_article_media/i)
  })
})

describe('article editor media selection rules', () => {
  it('accepts an image-only article with cover and gallery', () => {
    expect(
      validateArticleMediaSelection(
        form({ coverMediaId: 'img-1', galleryMediaIds: ['img-2'] }),
      ),
    ).toBeNull()
  })

  it('accepts a video-only article with a single external URL', () => {
    expect(
      validateArticleMediaSelection(
        form({ mediaType: 'video', videoUrl: 'https://youtu.be/abc' }),
      ),
    ).toBeNull()
  })

  it('rejects a missing media type so legacy articles must choose one', () => {
    expect(validateArticleMediaSelection(form({ mediaType: null }))).toContain('نوع الوسائط')
  })

  it('rejects an external video on an image article', () => {
    expect(
      validateArticleMediaSelection(form({ videoUrl: 'https://youtu.be/abc' })),
    ).toContain('فيديو')
  })

  it('rejects uploaded video on an image article', () => {
    expect(
      validateArticleMediaSelection(form({ videoMediaId: 'video-1' })),
    ).toContain('فيديو')
  })

  it('rejects cover and gallery images on a video article', () => {
    expect(
      validateArticleMediaSelection(
        form({ mediaType: 'video', coverMediaId: 'img-1' }),
      ),
    ).toContain('صورة')
    expect(
      validateArticleMediaSelection(
        form({ mediaType: 'video', galleryMediaIds: ['img-1'] }),
      ),
    ).toContain('صورة')
  })

  it('rejects an uploaded video and an external URL together', () => {
    expect(
      validateArticleMediaSelection(
        form({
          mediaType: 'video',
          videoUrl: 'https://youtu.be/abc',
          videoMediaId: 'video-1',
        }),
      ),
    ).toContain('واحداً')
  })

  it('detects the media that blocks a switch', () => {
    expect(hasImageMedia(form({ coverMediaId: 'img-1' }))).toBe(true)
    expect(hasImageMedia(form({ galleryMediaIds: ['img-2'] }))).toBe(true)
    expect(hasVideoMedia(form({ videoUrl: 'https://youtu.be/abc' }))).toBe(true)
    expect(hasVideoMedia(form({ videoMediaId: 'video-1' }))).toBe(true)
    expect(hasImageMedia(form({ mediaType: 'video' }))).toBe(false)
  })

  it('clears only the other media type when switching', () => {
    const source = form({
      mediaType: 'image' as ArticleMediaType,
      coverMediaId: 'img-1',
      galleryMediaIds: ['img-2'],
      videoUrl: '',
      videoMediaId: '',
    })
    expect(mediaPatchForType(source, 'video')).toEqual({
      mediaType: 'video',
      coverMediaId: '',
      galleryMediaIds: [],
    })

    const videoSource = form({
      mediaType: 'video',
      coverMediaId: '',
      galleryMediaIds: [],
      videoUrl: 'https://youtu.be/abc',
      videoMediaId: 'video-1',
    })
    expect(mediaPatchForType(videoSource, 'image')).toEqual({
      mediaType: 'image',
      videoUrl: '',
      videoMediaId: '',
    })
  })

  it('preserves unrelated editorial fields when switching media type', () => {
    const source = form({
      authorId: 'author-2',
      categoryId: 'cat-1',
      softwareName: 'NOOR',
      downloadUrl: 'https://example.com/app.apk',
      coverMediaId: 'img-1',
    })
    const patch = mediaPatchForType(source, 'video')
    expect(patch).not.toHaveProperty('softwareName')
    expect(patch).not.toHaveProperty('downloadUrl')
    expect(source.softwareName).toBe('NOOR')
  })
})
