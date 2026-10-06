import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CHAT_MESSAGE_COLUMNS,
  CHAT_QUERY_LIMIT,
  editChatMessage,
  getChatRoom,
  getLatestChatMessages,
  getOlderChatMessages,
  sendChatMessage,
  softDeleteChatMessage,
} from '../lib/supabase/queries/chat'

const { fromMock, recordedCalls, responseOverrides } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  recordedCalls: [] as Array<{
    table: string
    method: string
    args: unknown[]
  }>,
  responseOverrides: new Map<
    string,
    { data: unknown; error: { message: string } | null }
  >(),
}))

vi.mock('../lib/supabase/client', () => ({
  supabase: { from: fromMock },
}))

const messageRow = {
  id: 'message-1',
  room_id: 'room-1',
  sender_id: 'user-1',
  body: 'hello',
  created_at: '2026-01-01T00:00:00Z',
  edited_at: null,
  deleted_at: null,
}

function makeQuery(table: string) {
  const defaultResponse: { data: unknown; error: { message: string } | null } =
    table === 'chat_rooms'
      ? {
          data: {
            id: 'room-1',
            slug: 'chatty-dz',
            name: 'Chatty DZ',
            is_public: true,
            is_active: true,
          },
          error: null,
        }
      : table === 'public_profile_identity'
        ? { data: [], error: null }
        : { data: [messageRow], error: null }
  let response: { data: unknown; error: { message: string } | null } =
    responseOverrides.get(table) ?? defaultResponse

  const query: Record<string, unknown> = {}
  const chainMethods = [
    'select',
    'eq',
    'is',
    'order',
    'limit',
    'or',
    'insert',
    'update',
    'in',
  ]
  for (const method of chainMethods) {
    query[method] = (...args: unknown[]) => {
      recordedCalls.push({ table, method, args })
      return query
    }
  }
  query.limit = (...args: unknown[]) => {
    recordedCalls.push({ table, method: 'limit', args })
    if (Array.isArray(response.data)) {
      response = {
        ...response,
        data: response.data.slice(0, Number(args[0])),
      }
    }
    return query
  }
  query.maybeSingle = () => Promise.resolve(response)
  query.single = () => Promise.resolve({ data: messageRow, error: null })
  query.then = (
    resolve: (value: typeof response) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise.resolve(response).then(resolve, reject)
  return query
}

describe('Chatty DZ bounded database queries', () => {
  beforeEach(() => {
    recordedCalls.length = 0
    responseOverrides.clear()
    fromMock.mockReset()
    fromMock.mockImplementation((table: string) => makeQuery(table))
  })

  it('looks up only the active public chat room by its slug', async () => {
    await getChatRoom()
    expect(fromMock).toHaveBeenCalledWith('chat_rooms')
    expect(recordedCalls).toContainEqual({
      table: 'chat_rooms',
      method: 'select',
      args: ['id, slug, name, is_public, is_active'],
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_rooms',
      method: 'eq',
      args: ['slug', 'chatty-dz'],
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_rooms',
      method: 'eq',
      args: ['is_public', true],
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_rooms',
      method: 'eq',
      args: ['is_active', true],
    })
  })

  it('fetches only the latest 30 explicit message columns', async () => {
    await getLatestChatMessages('room-1')
    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'select',
      args: [CHAT_MESSAGE_COLUMNS],
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'limit',
      args: [CHAT_QUERY_LIMIT],
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'is',
      args: ['deleted_at', null],
    })
    expect(
      recordedCalls.filter(
        (call) => call.table === 'chat_messages' && call.method === 'order',
      ),
    ).toEqual([
      {
        table: 'chat_messages',
        method: 'order',
        args: ['created_at', { ascending: false }],
      },
      {
        table: 'chat_messages',
        method: 'order',
        args: ['id', { ascending: false }],
      },
    ])
  })

  it('uses a tuple cursor and bounded probe for older-history pagination', async () => {
    const cursor = {
      created_at: '2026-01-01T00:00:00Z',
      id: '00000000-0000-0000-0000-000000000001',
    }
    await getOlderChatMessages('room-1', cursor)
    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'or',
      args: [
        `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
      ],
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'limit',
      args: [CHAT_QUERY_LIMIT],
    })
  })

  it.each([
    [0, 0, false],
    [1, 1, false],
    [29, 29, false],
    [30, 30, false],
    [31, 30, true],
    [60, 30, true],
    [61, 30, true],
  ])(
    'probes %i rows, displays %i messages, hasOlder=%s',
    async (rowCount, expectedDisplayed, expectedHasOlder) => {
      responseOverrides.set('chat_messages', {
        data: Array.from({ length: rowCount }, (_, index) => ({
          ...messageRow,
          id: `message-${index}`,
          sender_id: null,
        })),
        error: null,
      })
      const result = await getLatestChatMessages('room-1')

      expect(result.messages).toHaveLength(expectedDisplayed)
      expect(result.hasOlder).toBe(expectedHasOlder)
      expect(recordedCalls).toContainEqual({
        table: 'chat_messages',
        method: 'limit',
        args: [CHAT_QUERY_LIMIT],
      })
    },
  )

  it('uses only the permitted write columns', async () => {
    await sendChatMessage('room-1', 'user-1', 'hello', new Map())
    await editChatMessage('message-1', 'user-1', 'edited', new Map())
    await softDeleteChatMessage('message-1', 'user-1')

    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'insert',
      args: [{ room_id: 'room-1', sender_id: 'user-1', body: 'hello' }],
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'update',
      args: [{ body: 'edited' }],
    })
    const deleteUpdate = recordedCalls.find(
      (call) =>
        call.table === 'chat_messages' &&
        call.method === 'update' &&
        'deleted_at' in (call.args[0] as object),
    )
    expect(deleteUpdate?.args[0]).toEqual({
      deleted_at: expect.any(String),
    })
    expect(recordedCalls).toContainEqual({
      table: 'chat_messages',
      method: 'eq',
      args: ['sender_id', 'user-1'],
    })
  })
})
