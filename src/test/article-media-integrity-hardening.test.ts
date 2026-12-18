import { describe, expect, it } from 'vitest'
import hardening from '../../supabase/migrations/0094_harden_article_media_integrity.sql?raw'
import publishHardening from '../../supabase/migrations/0093_harden_article_media_and_publish.sql?raw'

describe('0094 article media integrity hardening migration', () => {
  it('validates the full final state of an explicit-media article', () => {
    expect(hardening).toMatch(/create or replace function public\.assert_article_media_state\(p_article_id uuid\)/)
    expect(hardening).toContain('IMAGE_ARTICLE_CANNOT_HAVE_VIDEO_URL')
    expect(hardening).toContain('IMAGE_ARTICLE_CANNOT_HAVE_VIDEO')
    expect(hardening).toContain('IMAGE_ROLE_REQUIRES_IMAGE_MEDIA')
    expect(hardening).toContain('IMAGE_ARTICLE_REQUIRES_IMAGE_MEDIA')
    expect(hardening).toContain('VIDEO_ARTICLE_CANNOT_HAVE_IMAGES')
    expect(hardening).toContain('VIDEO_ROLE_REQUIRES_VIDEO_MEDIA')
    expect(hardening).toContain('VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO')
    expect(hardening).toContain('VIDEO_ARTICLE_REQUIRES_VIDEO_SOURCE')
  })

  it('blocks deleting the only video from a published video article (scenario 1)', () => {
    expect(hardening).toMatch(/after insert or update or delete on public\.article_media/)
    expect(hardening).toMatch(/perform public\.assert_article_media_state\(old\.article_id\)/)
    expect(hardening).toContain("if v_status = 'published' and v_count = 0 and v_video_url is null then")
    expect(hardening).toContain("raise exception 'VIDEO_ARTICLE_REQUIRES_VIDEO_SOURCE'")
  })

  it('blocks deleting the only image from a published image article (scenario 2)', () => {
    expect(hardening).toMatch(/perform public\.assert_article_media_state\(old\.article_id\)/)
    expect(hardening).toContain("if v_status = 'published' then")
    expect(hardening).toContain("raise exception 'IMAGE_ARTICLE_REQUIRES_IMAGE_MEDIA'")
  })

  it('validates both source and destination when media moves (scenario 3)', () => {
    expect(hardening).toMatch(/if new\.article_id is distinct from old\.article_id then/)
    expect(hardening).toMatch(/perform public\.assert_article_media_state\(old\.article_id\)/)
    expect(hardening).toMatch(/perform public\.assert_article_media_state\(new\.article_id\)/)
    expect(hardening).toContain('if old.article_id < new.article_id then')
  })

  it('revalidates affected articles after role and media changes (scenario 4)', () => {
    expect(hardening).toMatch(/create or replace function public\.validate_article_media_role\(\)/)
    expect(publishHardening).toContain('before insert or update of article_id, role, media_id')
    expect(hardening).toMatch(/article_media_preserve_published_media[\s\S]*deferrable initially deferred/)
    expect(hardening).toContain('not (am.article_id = old.article_id and am.media_id = old.media_id)')
  })

  it('rejects incompatible attached media type changes in both directions (scenarios 5 and 6)', () => {
    expect(hardening).toMatch(/before update of type on public\.media/)
    expect(hardening).toMatch(/create constraint trigger media_type_preserve_article_media[\s\S]*deferrable initially deferred/)
    expect(hardening).toContain('if new.type is not distinct from old.type then')
    expect(hardening).toMatch(/select distinct am\.article_id[\s\S]*where am\.media_id = new\.id/)
    expect(hardening).toContain('IMAGE_ROLE_REQUIRES_IMAGE_MEDIA')
    expect(hardening).toContain('VIDEO_ROLE_REQUIRES_VIDEO_MEDIA')
  })

  it('serializes concurrent video inserts by locking the parent article (scenario 7)', () => {
    expect(hardening).toMatch(/perform 1 from public\.articles where id = new\.article_id for update/)
    expect(hardening).toMatch(/from public\.articles[\s\S]*where id = new\.article_id[\s\S]*for update/)
    expect(hardening).toContain("raise exception 'VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO'")
  })

  it('handles cascading media deletion through the article_media delete guard (scenario 8)', () => {
    expect(hardening).toMatch(/before delete on public\.article_media/)
    expect(hardening).toMatch(/after insert or update or delete on public\.article_media/)
    expect(hardening).toMatch(/if tg_op = 'DELETE' then[\s\S]*perform public\.assert_article_media_state\(old\.article_id\)/)
  })

  it('keeps legacy mixed-media articles untouched and readable (scenario 9)', () => {
    expect(hardening).toContain('-- Legacy rows (media_type IS NULL) and missing parents are exempt.')
    expect(hardening).toMatch(/if not found or v_media_type is null then[\s\S]*return/)
    expect(hardening).toContain("if old.status <> 'published' and old.published_at is null then")
    expect(hardening).toContain("if tg_op = 'INSERT' then")
    expect(hardening).not.toMatch(/update public\.articles set media_type/i)
    expect(hardening).not.toMatch(/delete from public\.article_media/i)
    expect(hardening).not.toMatch(/delete from public\.media/i)
  })

  it('leaves download and attachment roles outside the image/video rules (scenario 10)', () => {
    expect(hardening).toContain("if new.role in ('cover', 'inline', 'gallery') then")
    expect(hardening).toContain("elsif new.role = 'video' then")
    expect(hardening).not.toContain("new.role in ('cover', 'inline', 'gallery', 'video', 'download')")
    expect(hardening).toContain('download')
    expect(hardening).toContain('attachment')
  })

  it('revokes internal trigger and helper functions from client roles', () => {
    for (const signature of [
      'public.assert_article_media_state(uuid)',
      'public.validate_article_media_type()',
      'public.validate_article_media_role()',
      'public.enforce_article_media_integrity()',
      'public.lock_article_media_parent()',
      'public.lock_media_attached_articles()',
      'public.enforce_media_type_article_integrity()',
    ]) {
      expect(hardening).toContain(
        `revoke all on function ${signature} from public, anon, authenticated;`,
      )
    }
    expect(hardening).not.toMatch(/grant execute on function public\.(assert_article_media_state|validate_article_media|enforce_|lock_)/i)
  })
})
