import { useEffect, useState } from 'react'
import { getActivePoll, votePoll, type PublicPoll } from '../lib/supabase/queries'
import { getOrCreateVisitorId } from '../lib/visitorId'
import { DEFAULT_LANGUAGE, type LanguageCode } from '../lib/locale'

interface PollWidgetProps {
  language: LanguageCode
}

const COPY: Record<string, {
  title: string
  vote: string
  voting: string
  votes: string
  voted: string
  error: string
  ends: string
  hint: string
}> = {
  arq: {
    title: 'استطلاع الرأي',
    vote: 'صوّت',
    voting: 'جارٍ التصويت…',
    votes: 'صوت',
    voted: 'شكرًا لمشاركتك',
    error: 'تعذر التصويت الآن. حاول مرة أخرى.',
    ends: 'ينتهي',
    hint: 'تصويت واحد لكل متصفح',
  },
  ar: {
    title: 'استطلاع الرأي',
    vote: 'صوّت',
    voting: 'جارٍ التصويت…',
    votes: 'صوت',
    voted: 'شكرًا لمشاركتك',
    error: 'تعذر التصويت الآن. حاول مرة أخرى.',
    ends: 'ينتهي',
    hint: 'تصويت واحد لكل متصفح',
  },
  en: {
    title: 'Reader poll',
    vote: 'Vote',
    voting: 'Voting…',
    votes: 'votes',
    voted: 'Thanks for voting',
    error: 'Could not submit your vote. Try again.',
    ends: 'Ends',
    hint: 'One vote per browser',
  },
  fr: {
    title: 'Sondage',
    vote: 'Voter',
    voting: 'Envoi…',
    votes: 'votes',
    voted: 'Merci pour votre vote',
    error: "Impossible d'enregistrer le vote. Réessayez.",
    ends: 'Fin',
    hint: 'Un vote par navigateur',
  },
  ru: {
    title: 'Опрос',
    vote: 'Голосовать',
    voting: 'Отправка…',
    votes: 'голосов',
    voted: 'Спасибо за голос',
    error: 'Не удалось отправить голос. Повторите попытку.',
    ends: 'До',
    hint: 'Один голос на браузер',
  },
}

function percent(votes: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((votes / total) * 100)
}

export function PollWidget({ language }: PollWidgetProps) {
  const copy = COPY[language] ?? COPY[DEFAULT_LANGUAGE]
  const [poll, setPoll] = useState<PublicPoll | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    let active = true
    const voterKey = getOrCreateVisitorId()
    getActivePoll(language, voterKey)
      .then((result) => {
        if (!active) return
        setPoll(result)
        setRevealed(Boolean(result?.hasVoted))
      })
      .catch(() => {
        if (active) setPoll(null)
      })
    return () => {
      active = false
    }
  }, [language])

  if (!poll) return null

  const submit = async () => {
    if (busy || !selected) return
    const voterKey = getOrCreateVisitorId()
    if (!voterKey) {
      setError(copy.error)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await votePoll(poll.id, selected, voterKey)
      setPoll((current) => {
        if (!current) return current
        const votesById = new Map(result.options.map((o) => [o.id, o.votes]))
        return {
          ...current,
          totalVotes: result.totalVotes,
          hasVoted: true,
          options: current.options.map((o) => ({
            ...o,
            votes: votesById.get(o.id) ?? o.votes,
          })),
        }
      })
      setRevealed(true)
    } catch {
      setError(copy.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="poll-widget" aria-labelledby="poll-widget-title">
      <div className="poll-widget__inner">
        <p className="poll-widget__eyebrow">
          <span className="poll-widget__dot" aria-hidden="true" />
          {copy.title}
        </p>
        <h2 className="poll-widget__question" id="poll-widget-title">
          {poll.question}
        </h2>

        <div className="poll-widget__options" role="group" aria-label={poll.question}>
          {poll.options.map((option) => {
            const pct = percent(option.votes, poll.totalVotes)
            const isSelected = selected === option.id
            return (
              <label
                key={option.id}
                className={`poll-widget__option${isSelected ? ' is-selected' : ''}${revealed ? ' is-revealed' : ''}`}
              >
                <input
                  type="radio"
                  name={`poll-${poll.id}`}
                  value={option.id}
                  checked={isSelected}
                  disabled={revealed || busy}
                  onChange={() => setSelected(option.id)}
                />
                {revealed ? (
                  <>
                    <span className="poll-widget__option-label">{option.label}</span>
                    <span className="poll-widget__bar" aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </span>
                    <span className="poll-widget__pct">{pct}%</span>
                  </>
                ) : (
                  <span className="poll-widget__option-label">{option.label}</span>
                )}
              </label>
            )
          })}
        </div>

        <div className="poll-widget__foot">
          {revealed ? (
            <p className="poll-widget__thanks" role="status">
              {copy.voted} · {poll.totalVotes} {copy.votes}
            </p>
          ) : (
            <button
              type="button"
              className="poll-widget__vote"
              onClick={() => void submit()}
              disabled={!selected || busy}
            >
              {busy ? copy.voting : copy.vote}
            </button>
          )}
        </div>

        {error && (
          <p className="poll-widget__error" role="alert">
            {error}
          </p>
        )}
        <p className="poll-widget__hint">
          {poll.endsAt
            ? `${copy.ends} ${new Date(poll.endsAt).toLocaleDateString()} · ${copy.hint}`
            : copy.hint}
        </p>
      </div>
    </aside>
  )
}
