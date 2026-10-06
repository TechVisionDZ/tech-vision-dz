-- ============================================================================
-- 0071_chatty_dz.sql
--
-- Database foundation for the single public Chatty DZ room.
--
-- Messages are durable across Auth account deletion: sender_id is nullable
-- and ON DELETE SET NULL preserves the row without retaining profile data.
-- Chat delivery uses private Supabase Broadcast, not Postgres Changes.
-- ============================================================================

-- ---- Public room catalog ---------------------------------------------------
create table public.chat_rooms (
    id         uuid primary key default gen_random_uuid(),
    slug       text not null unique,
    name       text not null,
    is_public  boolean not null default true,
    is_active  boolean not null default true,
    created_at timestamptz not null default now()
);

alter table public.chat_rooms enable row level security;

revoke all on table public.chat_rooms from public, anon, authenticated;

create policy "chat_rooms_select_public_active"
    on public.chat_rooms
    for select
    to anon, authenticated
    using (
        slug = 'chatty-dz'
        and is_public = true
        and is_active = true
    );

-- Moderators may inspect this room while it is inactive or private; ordinary
-- users still see only the public, active room above.
create policy "chat_rooms_select_admin_chatty_dz"
    on public.chat_rooms
    for select
    to authenticated
    using (
        slug = 'chatty-dz'
        and public.is_admin()
    );

grant select on public.chat_rooms to anon, authenticated;

-- ---- Durable chat messages -------------------------------------------------
create table public.chat_messages (
    id         uuid primary key default gen_random_uuid(),
    room_id    uuid not null references public.chat_rooms (id) on delete restrict,
    sender_id  uuid references auth.users (id) on delete set null,
    body       text not null,
    created_at timestamptz not null default now(),
    edited_at  timestamptz,
    deleted_at timestamptz,

    constraint chat_messages_body_not_blank
        check (body ~ '[^[:space:]]'),
    constraint chat_messages_body_max_length
        check (char_length(body) <= 2000)
);

create index chat_messages_room_created_id_idx
    on public.chat_messages (room_id, created_at desc, id desc);

alter table public.chat_messages enable row level security;
revoke all on table public.chat_messages from public, anon, authenticated;

create policy "chat_messages_select_public_active"
    on public.chat_messages
    for select
    to anon, authenticated
    using (
        deleted_at is null
        and exists (
            select 1
            from public.chat_rooms r
            where r.id = chat_messages.room_id
              and r.slug = 'chatty-dz'
              and r.is_public = true
              and r.is_active = true
        )
    );

-- Admins can inspect hidden/deleted messages in this room for moderation.
create policy "chat_messages_select_admin"
    on public.chat_messages
    for select
    to authenticated
    using (
        public.is_admin()
        and exists (
            select 1
            from public.chat_rooms r
            where r.id = chat_messages.room_id
              and r.slug = 'chatty-dz'
        )
    );

create policy "chat_messages_insert_own"
    on public.chat_messages
    for insert
    to authenticated
    with check (
        sender_id = (select auth.uid())
        and exists (
            select 1
            from public.chat_rooms r
            where r.id = chat_messages.room_id
              and r.slug = 'chatty-dz'
              and r.is_public = true
              and r.is_active = true
        )
    );

create policy "chat_messages_update_own"
    on public.chat_messages
    for update
    to authenticated
    using (
        sender_id = (select auth.uid())
        and deleted_at is null
        and exists (
            select 1
            from public.chat_rooms r
            where r.id = chat_messages.room_id
              and r.slug = 'chatty-dz'
              and r.is_public = true
              and r.is_active = true
        )
    )
    with check (
        sender_id = (select auth.uid())
        and exists (
            select 1
            from public.chat_rooms r
            where r.id = chat_messages.room_id
              and r.slug = 'chatty-dz'
        )
    );

create policy "chat_messages_update_admin"
    on public.chat_messages
    for update
    to authenticated
    using (
        public.is_admin()
        and exists (
            select 1
            from public.chat_rooms r
            where r.id = chat_messages.room_id
              and r.slug = 'chatty-dz'
        )
    )
    with check (
        public.is_admin()
        and exists (
            select 1
            from public.chat_rooms r
            where r.id = chat_messages.room_id
              and r.slug = 'chatty-dz'
        )
    );

grant select on public.chat_messages to anon, authenticated;
grant insert (room_id, sender_id, body)
    on public.chat_messages to authenticated;
grant update (body, deleted_at)
    on public.chat_messages to authenticated;

-- ---- Private, bounded-per-user token bucket -------------------------------
-- There is at most one state row per Auth user; clients receive no access.
create table public.chat_rate_limits (
    user_id        uuid primary key references auth.users (id) on delete cascade,
    tokens         numeric not null,
    last_refill_at timestamptz not null,
    constraint chat_rate_limits_tokens_range
        check (tokens >= 0 and tokens <= 5)
);

alter table public.chat_rate_limits enable row level security;
revoke all on table public.chat_rate_limits from public, anon, authenticated;

-- The trigger-only SECURITY DEFINER function needs this private state because
-- normal API roles intentionally have no privileges or RLS policy for it.
create or replace function public.chat_messages_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_actor_id uuid := auth.uid();
    v_now timestamptz := clock_timestamp();
    v_is_admin boolean := false;
    v_tokens numeric;
begin
    if tg_op = 'INSERT' then
        if v_actor_id is null or new.sender_id is distinct from v_actor_id then
            raise exception 'Chat message sender must match the authenticated user.';
        end if;

        if not exists (
            select 1
            from public.chat_rooms r
            where r.id = new.room_id
              and r.slug = 'chatty-dz'
              and r.is_public = true
              and r.is_active = true
        ) then
            raise exception 'Chat messages may only be sent to the active public Chatty DZ room.';
        end if;

        insert into public.chat_rate_limits (user_id, tokens, last_refill_at)
        values (v_actor_id, 4, v_now)
        on conflict (user_id) do update
        set tokens =
                least(
                    5::numeric,
                    public.chat_rate_limits.tokens
                    + greatest(
                        0::numeric,
                        extract(
                            epoch from (
                                greatest(public.chat_rate_limits.last_refill_at, v_now)
                                - public.chat_rate_limits.last_refill_at
                            )
                        )
                            / 12
                    )
                ) - 1,
            last_refill_at = greatest(public.chat_rate_limits.last_refill_at, v_now)
        where least(
                  5::numeric,
                  public.chat_rate_limits.tokens
                  + greatest(
                      0::numeric,
                      extract(
                          epoch from (
                              greatest(public.chat_rate_limits.last_refill_at, v_now)
                              - public.chat_rate_limits.last_refill_at
                          )
                      )
                          / 12
                  )
              ) >= 1
        returning tokens into v_tokens;

        if not found then
            raise exception using
                errcode = 'P0001',
                message = 'Chat message rate limit exceeded.';
        end if;

        return new;
    end if;

    if new.id is distinct from old.id
       or new.room_id is distinct from old.room_id
       or new.created_at is distinct from old.created_at then
        raise exception 'Chat message identity, room, and creation time are immutable.';
    end if;

    -- Auth deletion invokes ON DELETE SET NULL through the FK. Client roles
    -- cannot update sender_id (there is no grant for that column); allow only
    -- this one-way transition so retained history loses its Auth reference.
    if new.sender_id is distinct from old.sender_id
       and not (old.sender_id is not null and new.sender_id is null) then
        raise exception 'Chat message sender is immutable.';
    end if;

    if new.edited_at is distinct from old.edited_at then
        raise exception 'Chat message edited_at is managed by the database.';
    end if;

    if old.deleted_at is not null then
        if new.body is distinct from old.body
           or new.deleted_at is distinct from old.deleted_at then
            raise exception 'Deleted chat messages cannot be changed or restored.';
        end if;
        return new;
    end if;

    if new.body is distinct from old.body
       and new.deleted_at is distinct from old.deleted_at then
        raise exception 'A chat message cannot be edited and deleted in one update.';
    end if;

    if new.body is distinct from old.body then
        if v_actor_id is null or old.sender_id is distinct from v_actor_id then
            v_is_admin := public.is_admin();
            if v_is_admin then
                raise exception 'Moderators may soft-delete messages but cannot edit another sender''s body.';
            end if;
            raise exception 'Only the message sender may edit its body.';
        end if;

        new.edited_at := v_now;

        insert into public.chat_rate_limits (user_id, tokens, last_refill_at)
        values (v_actor_id, 4, v_now)
        on conflict (user_id) do update
        set tokens =
                least(
                    5::numeric,
                    public.chat_rate_limits.tokens
                    + greatest(
                        0::numeric,
                        extract(
                            epoch from (
                                greatest(public.chat_rate_limits.last_refill_at, v_now)
                                - public.chat_rate_limits.last_refill_at
                            )
                        )
                            / 12
                    )
                ) - 1,
            last_refill_at = greatest(public.chat_rate_limits.last_refill_at, v_now)
        where least(
                  5::numeric,
                  public.chat_rate_limits.tokens
                  + greatest(
                      0::numeric,
                      extract(
                          epoch from (
                              greatest(public.chat_rate_limits.last_refill_at, v_now)
                              - public.chat_rate_limits.last_refill_at
                          )
                      )
                          / 12
                  )
              ) >= 1
        returning tokens into v_tokens;

        if not found then
            raise exception using
                errcode = 'P0001',
                message = 'Chat message rate limit exceeded.';
        end if;
    elsif new.deleted_at is distinct from old.deleted_at then
        if new.deleted_at is null then
            raise exception 'Deleted chat messages cannot be restored.';
        end if;

        if v_actor_id is null or old.sender_id is distinct from v_actor_id then
            v_is_admin := public.is_admin();
            if not v_is_admin then
                raise exception 'Only the sender or an administrator may soft-delete a chat message.';
            end if;
        end if;

        new.deleted_at := v_now;
    end if;

    return new;
end;
$$;

revoke all on function public.chat_messages_before_write()
    from public, anon, authenticated;

create trigger trg_chat_messages_before_write
    before insert or update on public.chat_messages
    for each row
    execute function public.chat_messages_before_write();

-- ---- Authenticated-only private Broadcast authorization -------------------
-- Supabase owns realtime.messages and already enables RLS there. The exact
-- topic and extension checks authorize only receiving Broadcast events for
-- the one active public room. No client INSERT policy is created.
create policy "chatty_dz_authenticated_broadcast_select"
    on realtime.messages
    for select
    to authenticated
    using (
        extension = 'broadcast'
        and (select realtime.topic()) = 'chatty-dz'
        and exists (
            select 1
            from public.chat_rooms r
            where r.slug = 'chatty-dz'
              and r.is_public = true
              and r.is_active = true
        )
    );

-- ---- Minimal private Broadcast event trigger ------------------------------
create or replace function public.chat_messages_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_room_id uuid;
    v_topic_enabled boolean;
    v_payload jsonb;
    v_event text := 'chat_message';
begin
    if tg_op = 'DELETE' then
        v_room_id := old.room_id;
        v_payload := jsonb_build_object(
            'operation', 'delete',
            'id', old.id,
            'room_id', old.room_id
        );
    elsif tg_op = 'INSERT' then
        v_room_id := new.room_id;
        v_payload := jsonb_build_object(
            'operation', 'insert',
            'id', new.id,
            'room_id', new.room_id,
            'sender_id', new.sender_id,
            'body', new.body,
            'created_at', new.created_at
        );
    else
        v_room_id := new.room_id;

        if new.sender_id is distinct from old.sender_id
           and old.sender_id is not null
           and new.sender_id is null then
            v_payload := jsonb_build_object(
                'operation', 'sender_removed',
                'id', new.id,
                'room_id', new.room_id,
                'sender_id', null
            );
        elsif new.deleted_at is distinct from old.deleted_at
              and new.deleted_at is not null then
            v_payload := jsonb_build_object(
                'operation', 'soft_delete',
                'id', new.id,
                'room_id', new.room_id,
                'deleted_at', new.deleted_at
            );
        elsif new.body is distinct from old.body then
            v_payload := jsonb_build_object(
                'operation', 'edit',
                'id', new.id,
                'room_id', new.room_id,
                'sender_id', new.sender_id,
                'body', new.body,
                'edited_at', new.edited_at
            );
        else
            return null;
        end if;
    end if;

    select r.is_public and r.is_active
      into v_topic_enabled
      from public.chat_rooms r
     where r.id = v_room_id
       and r.slug = 'chatty-dz';

    if coalesce(v_topic_enabled, false) is false then
        return null;
    end if;

    begin
        perform realtime.send(v_payload, v_event, 'chatty-dz', true);
    exception
        when others then
            -- The durable row is authoritative. Keep the write committed and
            -- log only operation + SQLSTATE, never the message or payload.
            raise warning
                'Chatty DZ Broadcast failed (operation %, SQLSTATE %)',
                tg_op,
                sqlstate;
    end;

    return null;
end;
$$;

revoke all on function public.chat_messages_broadcast()
    from public, anon, authenticated;

create trigger trg_chat_messages_broadcast
    after insert or update or delete on public.chat_messages
    for each row
    execute function public.chat_messages_broadcast();

-- ---- Idempotent initial room seed -----------------------------------------
insert into public.chat_rooms (slug, name, is_public, is_active)
values ('chatty-dz', 'Chatty DZ', true, true)
on conflict (slug) do nothing;
