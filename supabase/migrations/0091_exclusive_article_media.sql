-- 0091_exclusive_article_media.sql
-- New articles are either image-only or video-only. Triggers validate every
-- write path (draft creation, draft updates, publishing and media relations)
-- while leaving untouched legacy articles readable and writable.
--
-- Legacy rows have articles.media_type = null and are deliberately skipped by
-- the article trigger: no backfill, no cleanup, no bulk update of old media.
-- A legacy article only enters the new rules once an editor saves it with an
-- explicit media type, and article_media writes require that explicit type.
begin;

alter table public.articles
  add column if not exists media_type text check (media_type in ('image', 'video'));

comment on column public.articles.media_type is
  'Exclusive media mode for articles created or edited after migration 0091. NULL means an untouched legacy article.';

create or replace function public.validate_article_media_type()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_media_type text := new.media_type;
  v_video_url text := nullif(btrim(coalesce(new.video_url, '')), '');
  v_count integer;
begin
  -- A still-legacy draft must not be published before an editor chooses an
  -- explicit media type. Unrelated updates to legacy published articles do not
  -- fire this trigger because it is limited to media_type/video_url/status.
  if v_media_type is null then
    if new.status = 'published' then
      raise exception 'ARTICLE_MEDIA_TYPE_REQUIRED'
        using errcode = '23514';
    end if;
    return new;
  end if;

  if v_media_type = 'image' then
    if v_video_url is not null then
      raise exception 'IMAGE_ARTICLE_CANNOT_HAVE_VIDEO_URL'
        using errcode = '23514';
    end if;
    select count(*) into v_count
    from public.article_media
    where article_id = new.id and role = 'video';
    if v_count > 0 then
      raise exception 'IMAGE_ARTICLE_CANNOT_HAVE_VIDEO'
        using errcode = '23514';
    end if;
  else
    select count(*) into v_count
    from public.article_media
    where article_id = new.id and role in ('cover', 'inline', 'gallery');
    if v_count > 0 then
      raise exception 'VIDEO_ARTICLE_CANNOT_HAVE_IMAGES'
        using errcode = '23514';
    end if;

    select count(*) into v_count
    from public.article_media
    where article_id = new.id and role = 'video';
    if v_count > 1 or (v_count = 1 and v_video_url is not null) then
      raise exception 'VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists articles_media_type_check on public.articles;
create trigger articles_media_type_check
  before insert or update of media_type, video_url, status
  on public.articles
  for each row execute function public.validate_article_media_type();

create or replace function public.validate_article_media_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_media_type text;
  v_video_url text;
  v_file_type text;
  v_count integer;
begin
  select media_type, nullif(btrim(coalesce(video_url, '')), '')
  into v_media_type, v_video_url
  from public.articles
  where id = new.article_id;

  -- Download/attachment files are orthogonal to the image/video rules and
  -- keep working on legacy articles. Adding display media to a legacy article
  -- requires choosing an explicit media type first; existing rows are untouched.
  if v_media_type is null then
    if new.role in ('cover', 'inline', 'gallery', 'video') then
      raise exception 'ARTICLE_MEDIA_TYPE_REQUIRED'
        using errcode = '23514';
    end if;
    return new;
  end if;

  select type into v_file_type from public.media where id = new.media_id;

  if new.role in ('cover', 'inline', 'gallery') then
    if v_media_type <> 'image' then
      raise exception 'VIDEO_ARTICLE_CANNOT_HAVE_IMAGES'
        using errcode = '23514';
    end if;
    if v_file_type is distinct from 'image' then
      raise exception 'IMAGE_ROLE_REQUIRES_IMAGE_MEDIA'
        using errcode = '23514';
    end if;
  elsif new.role = 'video' then
    if v_media_type <> 'video' then
      raise exception 'IMAGE_ARTICLE_CANNOT_HAVE_VIDEO'
        using errcode = '23514';
    end if;
    if v_video_url is not null then
      raise exception 'VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO'
        using errcode = '23514';
    end if;
    if v_file_type is distinct from 'video' then
      raise exception 'VIDEO_ROLE_REQUIRES_VIDEO_MEDIA'
        using errcode = '23514';
    end if;
    select count(*) into v_count
    from public.article_media
    where article_id = new.article_id and role = 'video' and media_id <> new.media_id;
    if v_count > 0 then
      raise exception 'VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO'
        using errcode = '23514';
    end if;
  end if;

  -- download and attachment remain untouched by the image/video rules.
  return new;
end;
$$;

drop trigger if exists article_media_exclusive_type_check on public.article_media;
create trigger article_media_exclusive_type_check
  before insert or update of role, media_id
  on public.article_media
  for each row execute function public.validate_article_media_role();

revoke all on function public.validate_article_media_type() from public;
revoke all on function public.validate_article_media_role() from public;

comment on function public.validate_article_media_type() is
  'Validates image-only/video-only article fields. Rows with media_type NULL are legacy and are not modified.';
comment on function public.validate_article_media_role() is
  'Rejects image media on video articles, video media on image articles and a second video. Download/attachment roles are unaffected.';

commit;
