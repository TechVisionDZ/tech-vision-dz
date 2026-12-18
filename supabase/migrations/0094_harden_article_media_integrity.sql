-- 0094_harden_article_media_integrity.sql
-- Forward-only hardening for 0091/0093 article media rules.
--
-- Protects published explicit-media articles from losing required media through
-- deletes, role changes, moves, cascading media deletes, or media.type changes.
-- Uses deferred constraint triggers so a single transaction can replace media
-- and still be validated against its final state. Legacy articles
-- (media_type IS NULL) stay exempt and untouched. Download and attachment
-- roles remain orthogonal and are not blocked by the image/video rules. The
-- download and attachment roles stay outside the image/video checks.
begin;

-- ---------------------------------------------------------------------------
-- 1. Shared full-state validation for an explicit-media article.
-- ---------------------------------------------------------------------------
create or replace function public.assert_article_media_state(p_article_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_media_type text;
  v_status text;
  v_video_url text;
  v_count integer;
  v_invalid integer;
begin
  if p_article_id is null then
    return;
  end if;

  select a.media_type, a.status, nullif(btrim(coalesce(a.video_url, '')), '')
  into v_media_type, v_status, v_video_url
  from public.articles a
  where a.id = p_article_id;

  -- Legacy rows (media_type IS NULL) and missing parents are exempt.
  if not found or v_media_type is null then
    return;
  end if;

  if v_media_type = 'image' then
    if v_video_url is not null then
      raise exception 'IMAGE_ARTICLE_CANNOT_HAVE_VIDEO_URL'
        using errcode = '23514';
    end if;

    select count(*) into v_count
    from public.article_media am
    where am.article_id = p_article_id and am.role = 'video';
    if v_count > 0 then
      raise exception 'IMAGE_ARTICLE_CANNOT_HAVE_VIDEO'
        using errcode = '23514';
    end if;

    select count(*) into v_invalid
    from public.article_media am
    join public.media m on m.id = am.media_id
    where am.article_id = p_article_id
      and am.role in ('cover', 'inline', 'gallery')
      and m.type is distinct from 'image';
    if v_invalid > 0 then
      raise exception 'IMAGE_ROLE_REQUIRES_IMAGE_MEDIA'
        using errcode = '23514';
    end if;

    if v_status = 'published' then
      select count(*) into v_count
      from public.article_media am
      join public.media m on m.id = am.media_id
      where am.article_id = p_article_id
        and am.role in ('cover', 'inline', 'gallery')
        and m.type = 'image';
      if v_count = 0 then
        raise exception 'IMAGE_ARTICLE_REQUIRES_IMAGE_MEDIA'
          using errcode = '23514';
      end if;
    end if;
  elsif v_media_type = 'video' then
    select count(*) into v_count
    from public.article_media am
    where am.article_id = p_article_id and am.role in ('cover', 'inline', 'gallery');
    if v_count > 0 then
      raise exception 'VIDEO_ARTICLE_CANNOT_HAVE_IMAGES'
        using errcode = '23514';
    end if;

    select count(*) into v_invalid
    from public.article_media am
    join public.media m on m.id = am.media_id
    where am.article_id = p_article_id
      and am.role = 'video'
      and m.type is distinct from 'video';
    if v_invalid > 0 then
      raise exception 'VIDEO_ROLE_REQUIRES_VIDEO_MEDIA'
        using errcode = '23514';
    end if;

    select count(*) into v_count
    from public.article_media am
    where am.article_id = p_article_id and am.role = 'video';
    if v_count > 1 or (v_count = 1 and v_video_url is not null) then
      raise exception 'VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO'
        using errcode = '23514';
    end if;

    if v_status = 'published' and v_count = 0 and v_video_url is null then
      raise exception 'VIDEO_ARTICLE_REQUIRES_VIDEO_SOURCE'
        using errcode = '23514';
    end if;
  end if;
end;
$$;

revoke all on function public.assert_article_media_state(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Article-level validation, preserving previously published legacy rows.
--    Legacy rows that were never published still need an explicit media type
--    before publishing. A previously published legacy row can be edited and
--    republished without being forced into the new exclusive mode.
-- ---------------------------------------------------------------------------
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
      if tg_op = 'INSERT' then
        raise exception 'ARTICLE_MEDIA_TYPE_REQUIRED'
          using errcode = '23514';
      end if;
      if old.status <> 'published' and old.published_at is null then
        raise exception 'ARTICLE_MEDIA_TYPE_REQUIRED'
          using errcode = '23514';
      end if;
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

-- ---------------------------------------------------------------------------
-- 3. Role/media trigger: lock the parent article row so concurrent video
--    inserts serialize, and exclude the row being replaced from the count.
-- ---------------------------------------------------------------------------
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
  if tg_op = 'UPDATE' then
    if old.article_id is distinct from new.article_id then
      if old.article_id < new.article_id then
        perform 1 from public.articles where id = old.article_id for update;
        perform 1 from public.articles where id = new.article_id for update;
      else
        perform 1 from public.articles where id = new.article_id for update;
        perform 1 from public.articles where id = old.article_id for update;
      end if;
    end if;
  end if;
  perform 1 from public.articles where id = new.article_id for update;

  select media_type, nullif(btrim(coalesce(video_url, '')), '')
  into v_media_type, v_video_url
  from public.articles
  where id = new.article_id
  for update;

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
    if tg_op = 'UPDATE' then
      select count(*) into v_count
      from public.article_media am
      where am.article_id = new.article_id
        and am.role = 'video'
        and am.media_id <> new.media_id
        and not (am.article_id = old.article_id and am.media_id = old.media_id);
    else
      select count(*) into v_count
      from public.article_media am
      where am.article_id = new.article_id
        and am.role = 'video'
        and am.media_id <> new.media_id;
    end if;
    if v_count > 0 then
      raise exception 'VIDEO_ARTICLE_ALLOWS_ONLY_ONE_VIDEO'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Lock the parent article on delete so delete/move/insert serialize.
-- ---------------------------------------------------------------------------
create or replace function public.lock_article_media_parent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.articles where id = old.article_id for update;
  return old;
end;
$$;

drop trigger if exists article_media_lock_parent_on_delete on public.article_media;
create trigger article_media_lock_parent_on_delete
  before delete on public.article_media
  for each row execute function public.lock_article_media_parent();

-- ---------------------------------------------------------------------------
-- 5. Deferred final-state validation for every article_media change.
--    Validates both the old/source article and the new/destination article.
--    Cascaded deletes remove the article_media row before this check runs.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_article_media_integrity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.assert_article_media_state(old.article_id);
    return old;
  elsif tg_op = 'UPDATE' then
    perform public.assert_article_media_state(old.article_id);
    if new.article_id is distinct from old.article_id then
      perform public.assert_article_media_state(new.article_id);
    end if;
    return new;
  else
    perform public.assert_article_media_state(new.article_id);
    return new;
  end if;
end;
$$;

drop trigger if exists article_media_preserve_published_media on public.article_media;
create constraint trigger article_media_preserve_published_media
  after insert or update or delete on public.article_media
  deferrable initially deferred
  for each row execute function public.enforce_article_media_integrity();

-- ---------------------------------------------------------------------------
-- 6. Media type changes: lock all attached article rows, then validate every
--    affected explicit-media article at commit.
-- ---------------------------------------------------------------------------
create or replace function public.lock_media_attached_articles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1
  from public.articles a
  where a.id in (
    select am.article_id
    from public.article_media am
    where am.media_id = new.id
  )
  order by a.id
  for update;
  return new;
end;
$$;

drop trigger if exists media_lock_attached_articles on public.media;
create trigger media_lock_attached_articles
  before update of type on public.media
  for each row execute function public.lock_media_attached_articles();

create or replace function public.enforce_media_type_article_integrity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_article_id uuid;
begin
  if new.type is not distinct from old.type then
    return new;
  end if;

  for v_article_id in
    select distinct am.article_id
    from public.article_media am
    where am.media_id = new.id
  loop
    perform public.assert_article_media_state(v_article_id);
  end loop;

  return new;
end;
$$;

drop trigger if exists media_type_preserve_article_media on public.media;
create constraint trigger media_type_preserve_article_media
  after update on public.media
  deferrable initially deferred
  for each row execute function public.enforce_media_type_article_integrity();

-- ---------------------------------------------------------------------------
-- 7. Function privileges.
-- ---------------------------------------------------------------------------
revoke all on function public.validate_article_media_type() from public, anon, authenticated;
revoke all on function public.validate_article_media_role() from public, anon, authenticated;
revoke all on function public.enforce_article_media_integrity() from public, anon, authenticated;
revoke all on function public.lock_article_media_parent() from public, anon, authenticated;
revoke all on function public.lock_media_attached_articles() from public, anon, authenticated;
revoke all on function public.enforce_media_type_article_integrity() from public, anon, authenticated;

comment on function public.assert_article_media_state(uuid) is
  'Internal full-state validator for explicit-media articles; legacy media_type NULL rows are exempt.';
comment on function public.validate_article_media_type() is
  'Validates article media fields. Legacy rows stay exempt; previously published legacy rows can still be edited and republished.';
comment on function public.enforce_article_media_integrity() is
  'Deferred final-state guard that keeps published explicit-media articles valid after media changes, moves, role changes and cascades.';
comment on function public.enforce_media_type_article_integrity() is
  'Deferred guard that rejects incompatible media.type changes for any attached explicit-media article.';

commit;
