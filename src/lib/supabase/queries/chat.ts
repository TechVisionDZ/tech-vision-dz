import { supabase } from '../client'

export const CHAT_PAGE_SIZE = 30
export const CHAT_ROOM_SLUG = 'chatty-dz'
export const CHAT_MESSAGE_COLUMNS =
  'id, room_id, sender_id, body, created_at, edited_at, deleted_at'
export const CHAT_QUERY_LIMIT = CHAT_PAGE_SIZE + 1

export interface ChatRoom {
  id: string
  slug: string
  name: string
  is_public: boolean
  is_active: boolean
}

export interface ChatMessageRecord {
  id: string
  room_id: string
  sender_id: string | null
  body: string
  created_at: string
  edited_at: string | null
  deleted_at: string | null
}

export interface ChatMessage extends ChatMessageRecord {
  senderName: string
}

export interface ChatMessagePage {
  messages: ChatMessage[]
  hasOlder: boolean
}

export interface ChatCursor {
  created_at: string
  id: string
}

export type ChatBroadcast =
  | {
      operation: 'insert'
      id: string
      room_id: string
      sender_id: string | null
      body: string
      created_at: string
    }
  | {
      operation: 'edit'
      id: string
      room_id: string
      sender_id: string | null
      body: string
      edited_at: string | null
    }
  | {
      operation: 'soft_delete'
      id: string
      room_id: string
      deleted_at: string
    }
  | {
      operation: 'sender_removed'
      id: string
      room_id: string
      sender_id: null
    }
  | {
      operation: 'delete'
      id: string
      room_id: string
    }

function throwIfError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message)
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

export function parseChatBroadcast(value: unknown): ChatBroadcast | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.room_id !== 'string'
  ) {
    return null
  }

  switch (value.operation) {
    case 'insert':
      return isNullableString(value.sender_id) &&
        typeof value.body === 'string' &&
        typeof value.created_at === 'string'
        ? {
            operation: 'insert',
            id: value.id,
            room_id: value.room_id,
            sender_id: value.sender_id,
            body: value.body,
            created_at: value.created_at,
          }
        : null
    case 'edit':
      return isNullableString(value.sender_id) &&
        typeof value.body === 'string' &&
        isNullableString(value.edited_at)
        ? {
            operation: 'edit',
            id: value.id,
            room_id: value.room_id,
            sender_id: value.sender_id,
            body: value.body,
            edited_at: value.edited_at,
          }
        : null
    case 'soft_delete':
      return typeof value.deleted_at === 'string'
        ? {
            operation: 'soft_delete',
            id: value.id,
            room_id: value.room_id,
            deleted_at: value.deleted_at,
          }
        : null
    case 'sender_removed':
      return value.sender_id === null
        ? {
            operation: 'sender_removed',
            id: value.id,
            room_id: value.room_id,
            sender_id: null,
          }
        : null
    case 'delete':
      return { operation: 'delete', id: value.id, room_id: value.room_id }
    default:
      return null
  }
}

export function sortChatMessages(messages: ChatMessage[]): ChatMessage[] {
  return [...messages].sort(
    (left, right) =>
      left.created_at.localeCompare(right.created_at) ||
      left.id.localeCompare(right.id),
  )
}

export function mergeChatMessages(
  current: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] {
  const byId = new Map(current.map((message) => [message.id, message]))
  for (const message of incoming) {
    const existing = byId.get(message.id)
    byId.set(message.id, {
      ...existing,
      ...message,
      senderName:
        message.senderName === 'مستخدم' && existing
          ? existing.senderName
          : message.senderName,
    })
  }
  return sortChatMessages([...byId.values()])
}

export function applyChatBroadcast(
  current: ChatMessage[],
  event: ChatBroadcast,
  fallbackSenderName = 'مستخدم',
): ChatMessage[] {
  if (event.operation === 'soft_delete' || event.operation === 'delete') {
    return current.filter((message) => message.id !== event.id)
  }

  if (event.operation === 'sender_removed') {
    return current.map((message) =>
      message.id === event.id
        ? { ...message, sender_id: null, senderName: 'مستخدم محذوف' }
        : message,
    )
  }

  if (event.operation === 'insert') {
    return mergeChatMessages(current, [
      {
        id: event.id,
        room_id: event.room_id,
        sender_id: event.sender_id,
        body: event.body,
        created_at: event.created_at,
        edited_at: null,
        deleted_at: null,
        senderName:
          event.sender_id === null ? 'مستخدم محذوف' : fallbackSenderName,
      },
    ])
  }

  return current.map((message) =>
    message.id === event.id
      ? {
          ...message,
          sender_id: event.sender_id,
          body: event.body,
          edited_at: event.edited_at,
        }
      : message,
  )
}

export async function getChatRoom(): Promise<ChatRoom | null> {
  const { data, error } = await supabase
    .from('chat_rooms')
    .select('id, slug, name, is_public, is_active')
    .eq('slug', CHAT_ROOM_SLUG)
    .eq('is_public', true)
    .eq('is_active', true)
    .maybeSingle()
  throwIfError(error)
  return (data as ChatRoom | null) ?? null
}

async function getSenderNames(
  senderIds: Array<string | null>,
  knownNames?: ReadonlyMap<string, string>,
): Promise<Map<string, string>> {
  const ids = [
    ...new Set(
      senderIds.filter(
        (id): id is string => id !== null && !knownNames?.has(id),
      ),
    ),
  ]
  if (ids.length === 0) return new Map()

  const { data, error } = await supabase
    .from('public_profile_identity')
    .select('id, display_name')
    .in('id', ids)
  throwIfError(error)

  const names = new Map<string, string>()
  for (const row of (data ?? []) as Array<{
    id: string
    display_name: string | null
  }>) {
    const name = row.display_name?.trim()
    if (name) names.set(row.id, name)
  }
  return names
}

async function mapMessageRows(
  rows: ChatMessageRecord[],
  knownNames?: ReadonlyMap<string, string>,
): Promise<ChatMessage[]> {
  const names = new Map(knownNames)
  for (const [id, name] of await getSenderNames(
    rows.map((row) => row.sender_id),
    knownNames,
  )) {
    names.set(id, name)
  }
  return rows.map((row) => ({
    ...row,
    senderName:
      row.sender_id === null
        ? 'مستخدم محذوف'
        : (names.get(row.sender_id) ?? 'مستخدم'),
  }))
}

async function mapMessagePage(
  rows: ChatMessageRecord[],
  knownNames?: ReadonlyMap<string, string>,
): Promise<ChatMessagePage> {
  const hasOlder = rows.length > CHAT_PAGE_SIZE
  const pageRows = rows.slice(0, CHAT_PAGE_SIZE)
  const messages = await mapMessageRows(pageRows, knownNames)
  return { messages: sortChatMessages(messages), hasOlder }
}

export async function getLatestChatMessages(
  roomId: string,
  knownNames?: ReadonlyMap<string, string>,
): Promise<ChatMessagePage> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select(CHAT_MESSAGE_COLUMNS)
    .eq('room_id', roomId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(CHAT_QUERY_LIMIT)
  throwIfError(error)
  return mapMessagePage((data ?? []) as ChatMessageRecord[], knownNames)
}

export async function getOlderChatMessages(
  roomId: string,
  cursor: ChatCursor,
  knownNames?: ReadonlyMap<string, string>,
): Promise<ChatMessagePage> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select(CHAT_MESSAGE_COLUMNS)
    .eq('room_id', roomId)
    .is('deleted_at', null)
    .or(
      `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
    )
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(CHAT_QUERY_LIMIT)
  throwIfError(error)
  return mapMessagePage((data ?? []) as ChatMessageRecord[], knownNames)
}

export async function sendChatMessage(
  roomId: string,
  senderId: string,
  body: string,
  knownNames?: ReadonlyMap<string, string>,
): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({ room_id: roomId, sender_id: senderId, body })
    .select(CHAT_MESSAGE_COLUMNS)
    .single()
  throwIfError(error)
  return (await mapMessageRows([data as ChatMessageRecord], knownNames))[0]
}

export async function editChatMessage(
  messageId: string,
  senderId: string,
  body: string,
  knownNames?: ReadonlyMap<string, string>,
): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from('chat_messages')
    .update({ body })
    .eq('id', messageId)
    .eq('sender_id', senderId)
    .select(CHAT_MESSAGE_COLUMNS)
    .single()
  throwIfError(error)
  return (await mapMessageRows([data as ChatMessageRecord], knownNames))[0]
}

export async function softDeleteChatMessage(
  messageId: string,
  senderId: string,
): Promise<void> {
  const { error } = await supabase
    .from('chat_messages')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', messageId)
    .eq('sender_id', senderId)
  throwIfError(error)
}
