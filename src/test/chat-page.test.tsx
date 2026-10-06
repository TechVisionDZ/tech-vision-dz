import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { AuthContext, type AuthState } from '../lib/auth-context'
import {
  applyChatBroadcast,
  mergeChatMessages,
  parseChatBroadcast,
  type ChatMessage,
} from '../lib/supabase/queries/chat'
import { ChatPage } from '../pages/ChatPage'

const mocks = vi.hoisted(() => ({
  getChatRoom: vi.fn(),
  getLatestChatMessages: vi.fn(),
  getOlderChatMessages: vi.fn(),
  sendChatMessage: vi.fn(),
  editChatMessage: vi.fn(),
  softDeleteChatMessage: vi.fn(),
  channel: vi.fn(),
  setAuth: vi.fn(),
  removeChannel: vi.fn(),
  on: vi.fn(),
  subscribe: vi.fn(),
  subscriptionCallback: vi.fn(),
  broadcastListener: vi.fn(),
}))

vi.mock('../lib/usePageMeta', () => ({ usePageMeta: vi.fn() }))

vi.mock('../lib/supabase/client', () => ({
  supabase: {
    channel: mocks.channel,
    removeChannel: mocks.removeChannel,
    realtime: { setAuth: mocks.setAuth },
  },
}))

vi.mock('../lib/supabase/queries/chat', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../lib/supabase/queries/chat')>()
  return {
    ...actual,
    getChatRoom: mocks.getChatRoom,
    getLatestChatMessages: mocks.getLatestChatMessages,
    getOlderChatMessages: mocks.getOlderChatMessages,
    sendChatMessage: mocks.sendChatMessage,
    editChatMessage: mocks.editChatMessage,
    softDeleteChatMessage: mocks.softDeleteChatMessage,
  }
})

const room = {
  id: 'room-1',
  slug: 'chatty-dz',
  name: 'Chatty DZ',
  is_public: true,
  is_active: true,
}

function makeMessage(
  id: string,
  overrides: Partial<ChatMessage> = {},
): ChatMessage {
  return {
    id,
    room_id: 'room-1',
    sender_id: 'user-1',
    body: `message ${id}`,
    created_at: '2026-01-01T00:00:00Z',
    edited_at: null,
    deleted_at: null,
    senderName: 'مستخدم',
    ...overrides,
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

function emitBroadcast(payload: unknown) {
  act(() => mocks.broadcastListener({ payload }))
}

function startReconciliation() {
  act(() => mocks.subscriptionCallback('SUBSCRIBED'))
}

function makeSession(): Session {
  return {
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
    expires_in: 3600,
    expires_at: 9999999999,
    token_type: 'bearer',
    user: {
      id: 'user-1',
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00Z',
      app_metadata: {},
      user_metadata: {},
    },
  }
}

function makeAuthState(session: Session | null): AuthState {
  return {
    loading: false,
    session,
    isAdmin: false,
    aal: session ? 'aal1' : null,
    nextAal: session ? 'aal1' : null,
    mfaNeeded: false,
    signIn: async () => ({ error: null }),
    signOut: async () => undefined,
  }
}

function renderChat(session: Session | null) {
  return render(
    <AuthContext.Provider value={makeAuthState(session)}>
      <MemoryRouter initialEntries={['/chat']}>
        <Routes>
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/auth/login" element={<div>LOGIN_PAGE</div>} />
          <Route path="/auth/register" element={<div>REGISTER_PAGE</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('Chatty DZ message helpers', () => {
  it('accepts only the minimal supported Broadcast payload shape', () => {
    expect(
      parseChatBroadcast({
        operation: 'insert',
        id: 'message-1',
        room_id: 'room-1',
        sender_id: null,
        body: 'hello',
        created_at: '2026-01-01T00:00:00Z',
        email: 'private@example.com',
      }),
    ).toEqual({
      operation: 'insert',
      id: 'message-1',
      room_id: 'room-1',
      sender_id: null,
      body: 'hello',
      created_at: '2026-01-01T00:00:00Z',
    })
    expect(parseChatBroadcast({ operation: 'insert', body: 'forged' })).toBeNull()
    expect(
      parseChatBroadcast({
        operation: 'soft_delete',
        id: 'message-1',
        room_id: 'room-1',
        deleted_at: '2026-01-01T00:00:00Z',
        body: 'must not be present',
      }),
    ).toEqual({
      operation: 'soft_delete',
      id: 'message-1',
      room_id: 'room-1',
      deleted_at: '2026-01-01T00:00:00Z',
    })

  })

  it('deduplicates by message ID and sorts by the timestamp/ID tuple', () => {
    const oldMessage = makeMessage('a', {
      created_at: '2026-01-01T00:00:00Z',
    })
    const newMessage = makeMessage('b', {
      created_at: '2026-01-01T00:00:01Z',
    })
    const updatedMessage = { ...oldMessage, body: 'edited' }
    expect(
      mergeChatMessages([newMessage, oldMessage], [updatedMessage]),
    ).toEqual([updatedMessage, newMessage])
  })

  it('applies edit, deletion and sender-removal events without leaking deleted bodies', () => {
    const message = makeMessage('message-1')
    const edited = applyChatBroadcast([message], {
      operation: 'edit',
      id: message.id,
      room_id: message.room_id,
      sender_id: 'user-1',
      body: 'updated',
      edited_at: '2026-01-01T00:01:00Z',
    })
    expect(edited[0].body).toBe('updated')

    const senderRemoved = applyChatBroadcast(edited, {
      operation: 'sender_removed',
      id: message.id,
      room_id: message.room_id,
      sender_id: null,
    })
    expect(senderRemoved[0].senderName).toBe('مستخدم محذوف')
    expect(senderRemoved[0].sender_id).toBeNull()

    expect(
      applyChatBroadcast(senderRemoved, {
        operation: 'soft_delete',
        id: message.id,
        room_id: message.room_id,
        deleted_at: '2026-01-01T00:02:00Z',
      }),
    ).toEqual([])
  })
})

describe('ChatPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const channelObject = {
      on: mocks.on,
      subscribe: mocks.subscribe,
    }
    mocks.channel.mockReturnValue(channelObject)
    mocks.on.mockImplementation((_type, _filter, callback) => {
      mocks.broadcastListener.mockImplementation(callback)
      return channelObject
    })
    mocks.subscribe.mockReturnValue(channelObject)
    mocks.subscribe.mockImplementation((callback) => {
      mocks.subscriptionCallback.mockImplementation(callback)
      return channelObject
    })
    mocks.setAuth.mockResolvedValue(undefined)
    mocks.removeChannel.mockResolvedValue('ok')
    mocks.getChatRoom.mockResolvedValue(room)
    mocks.getLatestChatMessages.mockResolvedValue({
      messages: [],
      hasOlder: false,
    })
    mocks.getOlderChatMessages.mockResolvedValue({
      messages: [],
      hasOlder: false,
    })
  })

  it('lets anonymous visitors read, prompts sign-in and never subscribes', async () => {
    mocks.getLatestChatMessages.mockResolvedValue({
      messages: [
        makeMessage('1', { sender_id: null, senderName: 'مستخدم محذوف' }),
      ],
      hasOlder: false,
    })
    renderChat(null)

    expect(await screen.findByText('message 1')).toBeInTheDocument()
    expect(screen.getByText('يمكنك قراءة المحادثة كزائر. سجّل الدخول للمشاركة.'))
      .toBeInTheDocument()
    expect(screen.getByText('مستخدم محذوف')).toBeInTheDocument()
    expect(mocks.channel).not.toHaveBeenCalled()
    expect(screen.queryByLabelText('رسالتك')).not.toBeInTheDocument()
  })

  it('subscribes only for an authenticated visitor to the private room topic', async () => {
    const rendered = renderChat(makeSession())

    await waitFor(() => expect(mocks.channel).toHaveBeenCalledWith(
      'chatty-dz',
      { config: { private: true } },
    ))
    expect(mocks.on).toHaveBeenCalledWith(
      'broadcast',
      { event: 'chat_message' },
      expect.any(Function),
    )
    expect(mocks.setAuth).toHaveBeenCalledWith('test-access-token')
    rendered.unmount()
    expect(mocks.removeChannel).toHaveBeenCalledWith({
      on: mocks.on,
      subscribe: mocks.subscribe,
    })
  })

  it('renders live inserts with a neutral identity and does not fetch profiles per event', async () => {
    renderChat(makeSession())
    await waitFor(() => expect(mocks.on).toHaveBeenCalled())
    const latestQueryCount = mocks.getLatestChatMessages.mock.calls.length

    for (const id of ['live-1', 'live-2']) {
      mocks.broadcastListener({
        payload: {
          operation: 'insert',
          id,
          room_id: 'room-1',
          sender_id: 'uncached-user',
          body: `message ${id}`,
          created_at: '2026-01-01T00:00:00Z',
        },
      })
    }

    expect(await screen.findByText('message live-1')).toBeInTheDocument()
    expect(await screen.findByText('message live-2')).toBeInTheDocument()
    expect(screen.getAllByText('مستخدم')).toHaveLength(2)
    expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(latestQueryCount)
  })

  it('sends a trimmed message using the authenticated identity', async () => {
    const sent = makeMessage('sent-1', { body: 'hello' })
    mocks.sendChatMessage.mockResolvedValue(sent)
    renderChat(makeSession())
    const input = await screen.findByLabelText('رسالتك')
    fireEvent.change(input, { target: { value: '  hello  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'إرسال' }))

    await waitFor(() =>
      expect(mocks.sendChatMessage).toHaveBeenCalledWith(
        'room-1',
        'user-1',
        'hello',
        expect.any(Map),
      ),
    )
    expect(await screen.findByText('hello')).toBeInTheDocument()
  })

  it('loads older messages only after explicit cursor pagination', async () => {
    const latest = Array.from({ length: 30 }, (_, index) =>
      makeMessage(String(index + 1).padStart(2, '0')),
    )
    mocks.getLatestChatMessages.mockResolvedValue({
      messages: latest,
      hasOlder: true,
    })
    mocks.getOlderChatMessages.mockResolvedValue({
      messages: [makeMessage('older')],
      hasOlder: false,
    })
    renderChat(null)
    fireEvent.click(await screen.findByRole('button', { name: 'تحميل الرسائل الأقدم' }))

    await waitFor(() =>
      expect(mocks.getOlderChatMessages).toHaveBeenCalledWith(
        'room-1',
        {
          created_at: latest[0].created_at,
          id: latest[0].id,
        },
        expect.any(Map),
      ),
    )
    expect(await screen.findByText('message older')).toBeInTheDocument()
  })

  it('invalidates loaded older history when bounded reconciliation runs', async () => {
    const latest = [makeMessage('latest-1')]
    const older = makeMessage('older-deleted-while-disconnected')
    mocks.getLatestChatMessages.mockResolvedValueOnce({
      messages: latest,
      hasOlder: true,
    })
    mocks.getLatestChatMessages.mockResolvedValueOnce({
      messages: latest,
      hasOlder: true,
    })
    mocks.getOlderChatMessages.mockResolvedValue({
      messages: [older],
      hasOlder: false,
    })
    renderChat(makeSession())

    fireEvent.click(
      await screen.findByRole('button', { name: 'تحميل الرسائل الأقدم' }),
    )
    expect(await screen.findByText(older.body)).toBeInTheDocument()

    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalled())
    mocks.subscriptionCallback('SUBSCRIBED')

    await waitFor(() =>
      expect(
        screen.queryByText('older-deleted-while-disconnected'),
      ).not.toBeInTheDocument(),
    )
    expect(
      screen.getByText('تم تحديث المحادثة؛ حمّل الرسائل الأقدم مجدداً عند الحاجة.'),
    ).toBeInTheDocument()
  })

  it('preserves a Broadcast insert received during reconciliation', async () => {
    const reconciliation = deferred<{
      messages: ChatMessage[]
      hasOlder: boolean
    }>()
    mocks.getLatestChatMessages
      .mockResolvedValueOnce({ messages: [], hasOlder: false })
      .mockReturnValueOnce(reconciliation.promise)
    renderChat(makeSession())
    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalled())

    startReconciliation()
    await waitFor(() =>
      expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(2),
    )
    emitBroadcast({
      operation: 'insert',
      id: 'insert-during-reconcile',
      room_id: 'room-1',
      sender_id: 'other-user',
      body: 'new during reconcile',
      created_at: '2026-01-01T00:01:00Z',
    })
    reconciliation.resolve({ messages: [], hasOlder: false })

    expect(await screen.findByText('new during reconcile')).toBeInTheDocument()
    expect(screen.getAllByText('new during reconcile')).toHaveLength(1)
    expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(2)
  })

  it('preserves a Broadcast edit newer than the reconciliation snapshot', async () => {
    const oldMessage = makeMessage('edit-during-reconcile', { body: 'old body' })
    const reconciliation = deferred<{
      messages: ChatMessage[]
      hasOlder: boolean
    }>()
    mocks.getLatestChatMessages
      .mockResolvedValueOnce({ messages: [oldMessage], hasOlder: false })
      .mockReturnValueOnce(
        reconciliation.promise.then(() => ({
          messages: [oldMessage],
          hasOlder: false,
        })),
      )
    renderChat(makeSession())
    expect(await screen.findByText('old body')).toBeInTheDocument()
    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalled())

    startReconciliation()
    await waitFor(() =>
      expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(2),
    )
    emitBroadcast({
      operation: 'edit',
      id: oldMessage.id,
      room_id: 'room-1',
      sender_id: 'user-1',
      body: 'new edited body',
      edited_at: '2026-01-01T00:02:00Z',
    })
    reconciliation.resolve({ messages: [oldMessage], hasOlder: false })

    expect(await screen.findByText('new edited body')).toBeInTheDocument()
    expect(screen.queryByText('old body')).not.toBeInTheDocument()
  })

  it('preserves a soft delete newer than the reconciliation snapshot', async () => {
    const message = makeMessage('delete-during-reconcile')
    const reconciliation = deferred<{
      messages: ChatMessage[]
      hasOlder: boolean
    }>()
    mocks.getLatestChatMessages
      .mockResolvedValueOnce({ messages: [message], hasOlder: false })
      .mockReturnValueOnce(reconciliation.promise)
    renderChat(makeSession())
    expect(await screen.findByText(message.body)).toBeInTheDocument()
    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalled())

    startReconciliation()
    await waitFor(() =>
      expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(2),
    )
    emitBroadcast({
      operation: 'soft_delete',
      id: message.id,
      room_id: 'room-1',
      deleted_at: '2026-01-01T00:02:00Z',
    })
    reconciliation.resolve({ messages: [message], hasOlder: false })

    await waitFor(() =>
      expect(screen.queryByText(message.body)).not.toBeInTheDocument(),
    )
  })

  it('replays multiple Broadcast changes over one reconciliation snapshot', async () => {
    const edited = makeMessage('multi-edit', { body: 'before edit' })
    const deleted = makeMessage('multi-delete')
    const reconciliation = deferred<{
      messages: ChatMessage[]
      hasOlder: boolean
    }>()
    mocks.getLatestChatMessages
      .mockResolvedValueOnce({ messages: [edited, deleted], hasOlder: false })
      .mockReturnValueOnce(reconciliation.promise)
    renderChat(makeSession())
    expect(await screen.findByText('before edit')).toBeInTheDocument()
    expect(await screen.findByText(deleted.body)).toBeInTheDocument()
    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalled())

    startReconciliation()
    await waitFor(() =>
      expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(2),
    )
    emitBroadcast({
      operation: 'insert',
      id: 'multi-insert',
      room_id: 'room-1',
      sender_id: 'other-user',
      body: 'insert survived',
      created_at: '2026-01-01T00:03:00Z',
    })
    emitBroadcast({
      operation: 'edit',
      id: edited.id,
      room_id: 'room-1',
      sender_id: 'user-1',
      body: 'edit survived',
      edited_at: '2026-01-01T00:04:00Z',
    })
    emitBroadcast({
      operation: 'soft_delete',
      id: deleted.id,
      room_id: 'room-1',
      deleted_at: '2026-01-01T00:05:00Z',
    })
    reconciliation.resolve({
      messages: [edited, deleted],
      hasOlder: false,
    })

    expect(await screen.findByText('insert survived')).toBeInTheDocument()
    expect(await screen.findByText('edit survived')).toBeInTheDocument()
    expect(screen.queryByText(deleted.body)).not.toBeInTheDocument()
    expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(2)
  })

  it('does not restore an older page that resolves after reconciliation', async () => {
    const latest = makeMessage('fresh-window', { body: 'fresh snapshot' })
    const staleOlderPage = makeMessage('stale-older-page', {
      body: 'stale older page',
    })
    const staleInFlightPage = makeMessage('stale-in-flight-page', {
      body: 'stale in-flight row',
    })
    const olderRequest = deferred<{
      messages: ChatMessage[]
      hasOlder: boolean
    }>()
    mocks.getLatestChatMessages
      .mockResolvedValueOnce({ messages: [latest], hasOlder: true })
      .mockResolvedValueOnce({ messages: [latest], hasOlder: true })
    mocks.getOlderChatMessages
      .mockResolvedValueOnce({
        messages: [staleOlderPage],
        hasOlder: true,
      })
      .mockReturnValueOnce(olderRequest.promise)
    renderChat(makeSession())
    expect(await screen.findByText(latest.body)).toBeInTheDocument()
    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalled())

    fireEvent.click(
      await screen.findByRole('button', { name: 'تحميل الرسائل الأقدم' }),
    )
    expect(await screen.findByText(staleOlderPage.body)).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'تحميل الرسائل الأقدم' }),
    )
    await waitFor(() =>
      expect(mocks.getOlderChatMessages).toHaveBeenCalledTimes(2),
    )

    startReconciliation()
    await waitFor(() =>
      expect(mocks.getLatestChatMessages).toHaveBeenCalledTimes(2),
    )
    await waitFor(() =>
      expect(
        screen.getByText('تم تحديث المحادثة؛ حمّل الرسائل الأقدم مجدداً عند الحاجة.'),
      ).toBeInTheDocument(),
    )
    olderRequest.resolve({ messages: [staleInFlightPage], hasOlder: false })

    await waitFor(() =>
      expect(
        screen.queryByText(staleInFlightPage.body),
      ).not.toBeInTheDocument(),
    )
    expect(screen.queryByText(staleOlderPage.body)).not.toBeInTheDocument()
    expect(screen.getByText(latest.body)).toBeInTheDocument()
  })
})
