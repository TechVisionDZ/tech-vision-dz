import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { supabase } from '../lib/supabase/client'
import {
  applyChatBroadcast,
  getChatRoom,
  getLatestChatMessages,
  getOlderChatMessages,
  mergeChatMessages,
  parseChatBroadcast,
  sendChatMessage,
  editChatMessage,
  softDeleteChatMessage,
  type ChatMessage,
  type ChatBroadcast,
  type ChatRoom,
} from '../lib/supabase/queries/chat'
import { usePageMeta } from '../lib/usePageMeta'

const CHAT_BODY_MAX_LENGTH = 2000
const MAX_RECONCILIATION_EVENTS = 100

function formatMessageTime(dateString: string): string {
  return new Intl.DateTimeFormat('ar-DZ', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateString))
}

function getActionError(error: unknown): string {
  if (
    error instanceof Error &&
    error.message.toLowerCase().includes('rate limit')
  ) {
    return 'أرسلت رسائل بسرعة. انتظر قليلاً ثم حاول مجدداً.'
  }
  return 'تعذر تنفيذ العملية. تحقق من اتصالك وحاول مرة أخرى.'
}

export function ChatPage() {
  usePageMeta({
    title: 'Chatty DZ',
    description: 'دردشة مجتمع TECH VISION DZ.',
    canonicalPath: '/chat',
  })
  const { loading: authLoading, session } = useAuth()
  const [room, setRoom] = useState<ChatRoom | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [body, setBody] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editBody, setEditBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [hasOlder, setHasOlder] = useState(false)
  const [sending, setSending] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [realtimeStatus, setRealtimeStatus] = useState<
    'connecting' | 'connected' | 'disconnected'
  >(session ? 'connecting' : 'disconnected')
  const [realtimeNotice, setRealtimeNotice] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const preserveScrollHeightRef = useRef<number | null>(null)
  const atBottomRef = useRef(true)
  const olderHistoryLoadedRef = useRef(false)
  const reconcilingRef = useRef(false)
  const historyGenerationRef = useRef(0)
  const reconciliationEventsRef = useRef<ChatBroadcast[] | null>(null)
  const reconciliationOverflowRef = useRef(false)
  const senderNamesRef = useRef(new Map<string, string>())

  function rememberSenderNames(items: ChatMessage[]) {
    for (const item of items) {
      if (item.sender_id && item.senderName !== 'مستخدم') {
        senderNamesRef.current.set(item.sender_id, item.senderName)
      }
    }
  }

  useEffect(() => {
    let active = true

    async function loadInitialChat() {
      try {
        const loadedRoom = await getChatRoom()
        if (!active) return
        if (!loadedRoom) {
          setRoom(null)
          setMessages([])
          setError('الدردشة غير متاحة حالياً.')
          return
        }

        const latest = await getLatestChatMessages(loadedRoom.id)
        if (!active) return
        rememberSenderNames(latest.messages)
        setRoom(loadedRoom)
        setMessages(latest.messages)
        setHasOlder(latest.hasOlder)
      } catch (loadError) {
        console.error('Chatty DZ initial load failed:', loadError)
        if (active) setError('تعذر تحميل الدردشة. حاول تحديث الصفحة.')
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadInitialChat()
    return () => {
      active = false
    }
  }, [])

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return

    const previousHeight = preserveScrollHeightRef.current
    if (previousHeight !== null) {
      list.scrollTop += list.scrollHeight - previousHeight
      preserveScrollHeightRef.current = null
    } else if (atBottomRef.current) {
      list.scrollTop = list.scrollHeight
    }
  }, [messages])

  const reconcileLatest = useCallback(async () => {
    if (!room || reconcilingRef.current) return
    reconcilingRef.current = true
    const generation = ++historyGenerationRef.current
    reconciliationEventsRef.current = []
    reconciliationOverflowRef.current = false
    try {
      const hadOlderHistory = olderHistoryLoadedRef.current
      const latest = await getLatestChatMessages(room.id, senderNamesRef.current)
      if (generation !== historyGenerationRef.current) return
      if (reconciliationOverflowRef.current) {
        throw new Error('Too many chat events arrived during reconciliation.')
      }

      const events = reconciliationEventsRef.current ?? []
      const reconciledMessages = events.reduce(
        (current, event) => applyChatBroadcast(current, event),
        latest.messages,
      )
      rememberSenderNames(latest.messages)
      olderHistoryLoadedRef.current = false
      setMessages(reconciledMessages)
      setHasOlder(latest.hasOlder)
      setError(null)
      setRealtimeNotice(
        hadOlderHistory
          ? 'تم تحديث المحادثة؛ حمّل الرسائل الأقدم مجدداً عند الحاجة.'
          : null,
      )
    } catch (reconcileError) {
      console.error('Chatty DZ reconciliation failed:', reconcileError)
      setRealtimeNotice('تعذرت مزامنة الرسائل الآن؛ يمكنك متابعة القراءة.')
    } finally {
      reconciliationEventsRef.current = null
      reconciliationOverflowRef.current = false
      reconcilingRef.current = false
    }
  }, [room])

  useEffect(() => {
    if (!room || !session?.user.id || !session.access_token) return

    const activeRoom = room
    const accessToken = session.access_token
    let active = true
    let channel: ReturnType<typeof supabase.channel> | null = null

    async function subscribeToRoom() {
      try {
        await supabase.realtime.setAuth(accessToken)
        if (!active) return
        setRealtimeStatus('connecting')

        channel = supabase
          .channel('chatty-dz', { config: { private: true } })
          .on('broadcast', { event: 'chat_message' }, ({ payload }) => {
            const event = parseChatBroadcast(payload)
            if (!event || event.room_id !== activeRoom.id) return
            const pendingEvents = reconciliationEventsRef.current
            if (pendingEvents) {
              if (pendingEvents.length < MAX_RECONCILIATION_EVENTS) {
                pendingEvents.push(event)
              } else {
                reconciliationOverflowRef.current = true
              }
            }
            setMessages((current) => applyChatBroadcast(current, event))
          })
          .subscribe((status) => {
            if (!active) return
            if (status === 'SUBSCRIBED') {
              setRealtimeStatus('connected')
              void reconcileLatest()
            } else if (
              status === 'CHANNEL_ERROR' ||
              status === 'TIMED_OUT' ||
              status === 'CLOSED'
            ) {
              setRealtimeStatus('disconnected')
              setRealtimeNotice('الاتصال المباشر متوقف؛ ستظل الرسائل قابلة للقراءة.')
            }
          })
      } catch (subscribeError) {
        console.error('Chatty DZ realtime subscription failed:', subscribeError)
        if (active) {
          setRealtimeStatus('disconnected')
          setRealtimeNotice('تعذر بدء التحديث المباشر؛ يمكنك متابعة القراءة.')
        }
      }
    }

    void subscribeToRoom()

    return () => {
      active = false
      if (channel) void supabase.removeChannel(channel)
    }
  }, [room, session?.access_token, session?.user.id, reconcileLatest])

  useEffect(() => {
    if (!session?.user.id || !room) return

    const reconcileWhenVisible = () => {
      if (document.visibilityState === 'visible') void reconcileLatest()
    }
    document.addEventListener('visibilitychange', reconcileWhenVisible)
    return () =>
      document.removeEventListener('visibilitychange', reconcileWhenVisible)
  }, [room, session?.user.id, reconcileLatest])

  async function loadOlderMessages() {
    if (!room || loadingOlder || reconcilingRef.current || messages.length === 0)
      return
    const generation = historyGenerationRef.current
    setLoadingOlder(true)
    setError(null)
    try {
      const oldest = messages[0]
      const older = await getOlderChatMessages(
        room.id,
        {
          created_at: oldest.created_at,
          id: oldest.id,
        },
        senderNamesRef.current,
      )
      if (generation !== historyGenerationRef.current) return
      rememberSenderNames(older.messages)
      if (older.messages.length > 0) {
        preserveScrollHeightRef.current =
          listRef.current?.scrollHeight ?? null
        olderHistoryLoadedRef.current = true
        setMessages((current) => mergeChatMessages(older.messages, current))
      }
      setHasOlder(older.hasOlder)
    } catch (loadError) {
      console.error('Chatty DZ history load failed:', loadError)
      setError('تعذر تحميل الرسائل الأقدم. حاول مرة أخرى.')
    } finally {
      setLoadingOlder(false)
    }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = body.trim()
    if (!room || !session?.user.id || !trimmed) return
    if (trimmed.length > CHAT_BODY_MAX_LENGTH) {
      setError('يجب ألا تتجاوز الرسالة 2000 حرف.')
      return
    }

    setSending(true)
    setError(null)
    try {
      const sent = await sendChatMessage(
        room.id,
        session.user.id,
        trimmed,
        senderNamesRef.current,
      )
      rememberSenderNames([sent])
      setMessages((current) => mergeChatMessages(current, [sent]))
      setBody('')
    } catch (sendError) {
      console.error('Chatty DZ send failed:', sendError)
      setError(getActionError(sendError))
    } finally {
      setSending(false)
    }
  }

  async function saveEdit(message: ChatMessage) {
    if (!session?.user.id) return
    const trimmed = editBody.trim()
    if (!trimmed || trimmed.length > CHAT_BODY_MAX_LENGTH) {
      setError('اكتب رسالة من 1 إلى 2000 حرف.')
      return
    }
    setActionId(message.id)
    setError(null)
    try {
      const updated = await editChatMessage(
        message.id,
        session.user.id,
        trimmed,
        senderNamesRef.current,
      )
      rememberSenderNames([updated])
      setMessages((current) => mergeChatMessages(current, [updated]))
      setEditingId(null)
      setEditBody('')
    } catch (editError) {
      console.error('Chatty DZ edit failed:', editError)
      setError(getActionError(editError))
    } finally {
      setActionId(null)
    }
  }

  async function deleteMessage(message: ChatMessage) {
    if (!session?.user.id) return
    setActionId(message.id)
    setError(null)
    try {
      await softDeleteChatMessage(message.id, session.user.id)
      setMessages((current) =>
        current.filter((item) => item.id !== message.id),
      )
    } catch (deleteError) {
      console.error('Chatty DZ delete failed:', deleteError)
      setError(getActionError(deleteError))
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="page-section chat-page">
      <div className="container container--narrow">
        <header className="chat-page__heading">
          <p className="chat-page__eyebrow">مجتمع TECH VISION DZ</p>
          <h1 className="page-title">Chatty DZ</h1>
          <p className="page-title__description">
            مساحة للنقاش وتبادل الأفكار باحترام.
          </p>
        </header>

        <section className="chat-panel" aria-label="دردشة Chatty DZ">
          <div className="chat-panel__top">
            <div>
              <h2>{room?.name ?? 'Chatty DZ'}</h2>
              <p>تجنّب مشاركة المعلومات الشخصية واحترم بقية الأعضاء.</p>
            </div>
            {session && (
              <span
                className={`chat-status chat-status--${realtimeStatus}`}
                aria-label={
                  realtimeStatus === 'connected'
                    ? 'التحديث المباشر متصل'
                    : realtimeStatus === 'connecting'
                      ? 'جارٍ الاتصال بالتحديث المباشر'
                      : 'التحديث المباشر غير متصل'
                }
                title={
                  realtimeStatus === 'connected'
                    ? 'متصل'
                    : realtimeStatus === 'connecting'
                      ? 'جارٍ الاتصال'
                      : 'غير متصل'
                }
              />
            )}
          </div>

          {error && (
            <p className="chat-message chat-message--error" role="alert">
              {error}
            </p>
          )}
          {realtimeNotice && (
            <p className="chat-message chat-message--notice" role="status">
              {realtimeNotice}
            </p>
          )}

          <div
            ref={listRef}
            className="chat-messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            onScroll={(event) => {
              const element = event.currentTarget
              atBottomRef.current =
                element.scrollHeight - element.scrollTop - element.clientHeight <
                48
            }}
          >
            {loading ? (
              <p className="chat-empty" role="status">
                جارٍ تحميل المحادثة...
              </p>
            ) : messages.length === 0 ? (
              <p className="chat-empty">لا توجد رسائل بعد. ابدأ الحديث!</p>
            ) : (
              <>
                {hasOlder && (
                  <button
                    type="button"
                    className="button button--secondary button--sm chat-load-older"
                    onClick={() => void loadOlderMessages()}
                    disabled={loadingOlder}
                  >
                    {loadingOlder ? 'جارٍ التحميل...' : 'تحميل الرسائل الأقدم'}
                  </button>
                )}
                {messages.map((message) => {
                  const isOwner =
                    session?.user.id !== undefined &&
                    message.sender_id === session.user.id
                  const isEditing = editingId === message.id
                  return (
                    <article className="chat-message-row" key={message.id}>
                      <div className="chat-message-row__meta">
                        <strong>
                          {message.sender_id === null
                            ? 'مستخدم محذوف'
                            : message.senderName}
                        </strong>
                        <time dateTime={message.created_at}>
                          {formatMessageTime(message.created_at)}
                        </time>
                        {message.edited_at && <span>معدّلة</span>}
                      </div>
                      {isEditing ? (
                        <form
                          className="chat-edit-form"
                          onSubmit={(event) => {
                            event.preventDefault()
                            void saveEdit(message)
                          }}
                        >
                          <textarea
                            aria-label="تعديل الرسالة"
                            maxLength={CHAT_BODY_MAX_LENGTH}
                            value={editBody}
                            onChange={(event) => setEditBody(event.target.value)}
                            rows={3}
                          />
                          <div className="chat-message-row__actions">
                            <button
                              className="button button--primary button--sm"
                              type="submit"
                              disabled={actionId === message.id}
                            >
                              حفظ
                            </button>
                            <button
                              className="button button--ghost button--sm"
                              type="button"
                              onClick={() => setEditingId(null)}
                            >
                              إلغاء
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <p className="chat-message-row__body">{message.body}</p>
                          {isOwner && (
                            <div className="chat-message-row__actions">
                              <button
                                className="button button--ghost button--sm"
                                type="button"
                                onClick={() => {
                                  setEditingId(message.id)
                                  setEditBody(message.body)
                                }}
                                disabled={actionId === message.id}
                              >
                                تعديل
                              </button>
                              <button
                                className="button button--ghost button--sm"
                                type="button"
                                onClick={() => void deleteMessage(message)}
                                disabled={actionId === message.id}
                              >
                                حذف
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </article>
                  )
                })}
              </>
            )}
          </div>

          {authLoading ? (
            <p className="chat-login-hint" role="status">
              جارٍ التحقق من الحساب...
            </p>
          ) : session ? (
            <form className="chat-compose" onSubmit={handleSend}>
              <label className="chat-compose__label" htmlFor="chat-message-input">
                رسالتك
              </label>
              <textarea
                id="chat-message-input"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="اكتب رسالة..."
                maxLength={CHAT_BODY_MAX_LENGTH}
                rows={3}
                disabled={sending || !room}
              />
              <div className="chat-compose__footer">
                <span>{body.length}/{CHAT_BODY_MAX_LENGTH}</span>
                <button
                  className="button button--primary"
                  type="submit"
                  disabled={
                    sending ||
                    !room ||
                    !body.trim() ||
                    body.trim().length > CHAT_BODY_MAX_LENGTH
                  }
                >
                  {sending ? 'جارٍ الإرسال...' : 'إرسال'}
                </button>
              </div>
            </form>
          ) : (
            <div className="chat-login-hint">
              <p>يمكنك قراءة المحادثة كزائر. سجّل الدخول للمشاركة.</p>
              <div>
                <Link
                  className="button button--primary button--sm"
                  to="/auth/login"
                  state={{ from: '/chat' }}
                >
                  تسجيل الدخول
                </Link>
                <Link
                  className="button button--secondary button--sm"
                  to="/auth/register"
                >
                  إنشاء حساب
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
