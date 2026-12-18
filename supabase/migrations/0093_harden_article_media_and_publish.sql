-- 0093_harden_article_media_and_publish.sql
-- Hardens the 0091 exclusive media rules:
--   1. article_media trigger now also fires when article_id changes, so a media
--      relationship cannot be moved into an incompatible article.
--   2. Publishing validates complete media requirements. Drafts stay incomplete.
--
-- Legacy rows (articles.media_type IS NULL) are still untouched and readable.
begin;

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
  v_invalid integer;
begin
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

    if new.status = 'published' then
      select count(*) into v_invalid
      from public.article_media am
      join public.media m on m.id = am.media_id
      where am.article_id = new.id
        and am.role in ('cover', 'inline', 'gallery')
        and m.type is distinct from 'image';
      if v_invalid > 0 then
        raise exception 'IMAGE_ROLE_REQUIRES_IMAGE_MEDIA'
          using errcode = '23514';
      end if;

      select count(*) into v_count
      from public.article_media am
      join public.media m on m.id = am.media_id
      where am.article_id = new.id
        and am.role in ('cover', 'inline', 'gallery')
        and m.type = 'image';
      if v_count = 0 then
        raise exception 'IMAGE_ARTICLE_REQUIRES_IMAGE_MEDIA'
          using errcode = '23514';
      end if;
    end if;
  else
    select count(*) into v_count
    from public.article_media
    where article_id = new.id and role in ('cover', 'inline', 'gallery');
    if v_count > 0 then
      raise exception 'VIDEO_ARTICLE_CANNOT_HAVE_IMAGES'
        using errcode = '23514';
    end if;

    select count(*) into v_invalid
    from public.article_media am
    join public.media m on m.id = am.media_id
    where am.article_id = new.id
      and am.role = 'video'
      and m.type is distinct from 'video';
    if v_invalid > 0 then
      raise exception 'VIDEO_ROLE_REQUIRES_VIDEO_MEDIA'
        using errcode = '23514';
    end if;

    select count(*) into v_count
    from public.article_media
    where article_id = new.id and role = 'video';
    if v_count > 1 or (v_count = 1 and v_video_url is not null) then
      raise exception 'VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO'
        using errcode = '23514';
    end if;

    if new.status = 'published' and v_count = 0 and v_video_url is null then
      raise exception 'VIDEO_ARTICLE_REQUIRES_VIDEO_SOURCE'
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

  return new;
end;
$$;

drop trigger if exists article_media_exclusive_type_check on public.article_media;
create trigger article_media_exclusive_type_check
  before insert or update of article_id, role, media_id
  on public.article_media
  for each row execute function public.validate_article_media_role();

revoke all on function public.validate_article_media_type() from public;
revoke all on function public.validate_article_media_role() from public;

comment on function public.validate_article_media_type() is
  'Validates image-only/video-only article fields and complete media requirements at publish time. NULL media_type rows are legacy and are not modified.';
comment on function public.validate_article_media_role() is
  'Validates every insert, role change, media change and article move. Rejects invalid image/video combinations; download and attachment roles are unaffected.';

commit;
