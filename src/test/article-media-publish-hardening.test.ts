import { describe, expect, it } from 'vitest'
import migration from '../../supabase/migrations/0093_harden_article_media_and_publish.sql?raw'
import {
  validateArticleForPublish,
  validateArticleMediaSelection,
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

describe('0093 media trigger hardening migration', () => {
  it('fires on article moves, role changes and media changes', () => {
    expect(migration).toContain('before insert or update of article_id, role, media_id')
    expect(migration).toContain('on public.article_media')
    expect(migration).toContain('where id = new.article_id')
    expect(migration).toContain('IMAGE_ARTICLE_CANNOT_HAVE_VIDEO')
    expect(migration).toContain('VIDEO_ARTICLE_CANNOT_HAVE_IMAGES')
    expect(migration).toContain('IMAGE_ROLE_REQUIRES_IMAGE_MEDIA')
    expect(migration).toContain('VIDEO_ROLE_REQUIRES_VIDEO_MEDIA')
  })

  it('validates complete media requirements only when publishing', () => {
    expect(migration).toContain("if new.status = 'published' then")
    expect(migration).toContain('IMAGE_ARTICLE_REQUIRES_IMAGE_MEDIA')
    expect(migration).toContain('VIDEO_ARTICLE_REQUIRES_VIDEO_SOURCE')
    expect(migration).toContain(
      "if new.status = 'published' and v_count = 0 and v_video_url is null then",
    )
    expect(migration).toContain('v_count > 1 or (v_count = 1 and v_video_url is not null)')
    expect(migration).toContain('m.type = \'image\'')
    expect(migration).toContain("m.type is distinct from 'video'")
  })

  it('keeps legacy rows readable and untouched', () => {
    expect(migration).toContain('if v_media_type is null then')
    expect(migration).not.toMatch(/update public\.articles set media_type/i)
    expect(migration).not.toMatch(/delete from public\.article_media/i)
  })

  it('keeps download and attachment roles unaffected', () => {
    expect(migration).toContain('if new.role in (\'cover\', \'inline\', \'gallery\', \'video\')')
    expect(migration).toContain('download and attachment')
  })
})

describe('publishing media validation', () => {
  it('accepts a video article with exactly one uploaded video', () => {
    expect(
      validateArticleForPublish(form({ mediaType: 'video', videoMediaId: 'video-1' })),
    ).toBeNull()
  })

  it('accepts a video article with exactly one external URL', () => {
    expect(
      validateArticleForPublish(
        form({ mediaType: 'video', videoUrl: 'https://youtu.be/abc' }),
      ),
    ).toBeNull()
  })

  it('rejects publishing a video article without a source', () => {
    expect(
      validateArticleForPublish(form({ mediaType: 'video' })),
    ).toContain('يتطلب')
  })

  it('rejects publishing a video article with both sources', () => {
    expect(
      validateArticleForPublish(
        form({
          mediaType: 'video',
          videoUrl: 'https://youtu.be/abc',
          videoMediaId: 'video-1',
        }),
      ),
    ).toContain('واحداً')
  })

  it('rejects publishing an image article without image media', () => {
    expect(
      validateArticleForPublish(form({ mediaType: 'image' })),
    ).toContain('يتطلب')
  })

  it('rejects publishing an image article with video media', () => {
    expect(
      validateArticleForPublish(form({ mediaType: 'image', videoMediaId: 'video-1' })),
    ).toContain('فيديو')
    expect(
      validateArticleForPublish(
        form({ mediaType: 'image', videoUrl: 'https://youtu.be/abc' }),
      ),
    ).toContain('فيديو')
  })

  it('rejects publishing a video article with image media', () => {
    expect(
      validateArticleForPublish(
        form({ mediaType: 'video', coverMediaId: 'img-1', videoMediaId: 'video-1' }),
      ),
    ).toContain('صورة')
  })

  it('accepts an image article with a cover before publishing', () => {
    expect(
      validateArticleForPublish(form({ mediaType: 'image', coverMediaId: 'img-1' })),
    ).toBeNull()
  })

  it('still allows incomplete drafts', () => {
    expect(validateArticleMediaSelection(form({ mediaType: 'video' }))).toBeNull()
    expect(validateArticleMediaSelection(form({ mediaType: 'image' }))).toBeNull()
  })
})
