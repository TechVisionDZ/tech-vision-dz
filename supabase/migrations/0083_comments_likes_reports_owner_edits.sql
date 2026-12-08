-- 0083_comments_likes_reports_owner_edits.sql
-- Additive: comment likes, reports, owner edit/delete, admin moderation helpers.
-- Preserves pending moderation model (public reads approved only).

begin;

-- ---- comment likes ---------------------------------------------------------
create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.comment_likes enable row level security;

create policy comment_likes_select_public
  on public.comment_likes for select to anon, authenticated
  using (exists (
    select 1 from public.comments c
    where c.id = comment_likes.comment_id and c.status = 'approved'
  ));

create policy comment_likes_insert_own
  on public.comment_likes for insert to authenticated
  with check (auth.uid() = user_id and exists (
    select 1 from public.comments c
    where c.id = comment_likes.comment_id and c.status = 'approved'
  ));

create policy comment_likes_delete_own
  on public.comment_likes for delete to authenticated
  using (auth.uid() = user_id);

create index if not exists comment_likes_user_idx on public.comment_likes (user_id);

grant select on public.comment_likes to anon, authenticated;
grant insert, delete on public.comment_likes to authenticated;

-- ---- comment reports -------------------------------------------------------
create table if not exists public.comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint comment_reports_unique unique (comment_id, reporter_user_id)
);

alter table public.comment_reports enable row level security;

create policy comment_reports_insert_own
  on public.comment_reports for insert to authenticated
  with check (auth.uid() = reporter_user_id and exists (
    select 1 from public.comments c
    where c.id = comment_reports.comment_id and c.status = 'approved'
  ));

create policy comment_reports_select_admin
  on public.comment_reports for select to authenticated
  using (public.is_admin());

create policy comment_reports_update_admin
  on public.comment_reports for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists comment_reports_status_idx on public.comment_reports (status, created_at desc);
create index if not exists comment_reports_comment_idx on public.comment_reports (comment_id);

grant insert on public.comment_reports to authenticated;
grant select, update on public.comment_reports to authenticated;

-- ---- owner edit/delete own comments (keeps moderation model) ---------------
-- Owners can update body of their own comment; status must remain unchanged by owner.
create policy comments_update_own
  on public.comments for update to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

-- Prevent non-admin from changing moderation status/ownership via trigger guard.
create or replace function public.guard_comment_owner_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if new.author_id is distinct from old.author_id
     or new.article_id is distinct from old.article_id
     or new.parent_id is distinct from old.parent_id
     or new.status is distinct from old.status
     or new.created_at is distinct from old.created_at then
    raise exception 'not allowed';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists comments_guard_owner_update on public.comments;
create trigger comments_guard_owner_update
  before update on public.comments
  for each row execute function public.guard_comment_owner_update();

create policy comments_delete_own
  on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

grant delete on public.comments to authenticated;

-- ---- admin convenience view counts (RPC) -----------------------------------
create or replace function public.get_comment_like_counts(p_comment_ids uuid[])
returns table(comment_id uuid, likes_count bigint)
language sql stable security definer
set search_path = ''
as $$
  select cl.comment_id, count(*)::bigint as likes_count
  from public.comment_likes cl
  where cl.comment_id = any(coalesce(p_comment_ids, array[]::uuid[]))
  group by cl.comment_id;
$$;

revoke execute on function public.get_comment_like_counts(uuid[]) from public;
grant execute on function public.get_comment_like_counts(uuid[]) to anon, authenticated;

commit;
