import { supabase } from '../client'
import { DEFAULT_LANGUAGE } from '../../locale'

export interface PublicPollOption {
  id: string
  label: string
  votes: number
  sortOrder: number
}

export interface PublicPoll {
  id: string
  question: string
  endsAt: string | null
  totalVotes: number
  hasVoted: boolean
  options: PublicPollOption[]
}

interface ActivePollDoc {
  id: string
  question: string | null
  endsAt: string | null
  totalVotes: number | null
  hasVoted: boolean | null
  options:
    | { id: string; label: string | null; votes: number | null; sortOrder: number | null }[]
    | null
}

function mapActivePoll(doc: ActivePollDoc | null): PublicPoll | null {
  if (!doc?.id) return null
  const options = (doc.options ?? [])
    .filter((o) => o.id && o.label)
    .map((o) => ({
      id: o.id,
      label: o.label ?? '',
      votes: typeof o.votes === 'number' ? o.votes : 0,
      sortOrder: typeof o.sortOrder === 'number' ? o.sortOrder : 0,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder)
  if (options.length === 0) return null
  return {
    id: doc.id,
    question: doc.question ?? '',
    endsAt: doc.endsAt ?? null,
    totalVotes: typeof doc.totalVotes === 'number' ? doc.totalVotes : 0,
    hasVoted: Boolean(doc.hasVoted),
    options,
  }
}

export async function getActivePoll(
  languageCode: string = DEFAULT_LANGUAGE,
  voterKey: string | null = null,
): Promise<PublicPoll | null> {
  const { data, error } = await supabase.rpc('get_active_poll', {
    p_lang: languageCode,
    p_voter_key: voterKey,
  })
  if (error) {
    throw error
  }
  return mapActivePoll((data ?? null) as ActivePollDoc | null)
}

export interface VotePollResult {
  voted: boolean
  alreadyVoted: boolean
  totalVotes: number
  options: { id: string; votes: number }[]
}

export async function votePoll(
  pollId: string,
  optionId: string,
  voterKey: string,
): Promise<VotePollResult> {
  const { data, error } = await supabase.rpc('vote_poll', {
    p_poll_id: pollId,
    p_option_id: optionId,
    p_voter_key: voterKey,
  })
  if (error) {
    throw error
  }
  const doc = (data ?? {}) as {
    voted?: boolean
    alreadyVoted?: boolean
    totalVotes?: number
    options?: { id: string; votes: number }[]
  }
  return {
    voted: Boolean(doc.voted),
    alreadyVoted: Boolean(doc.alreadyVoted),
    totalVotes: typeof doc.totalVotes === 'number' ? doc.totalVotes : 0,
    options: (doc.options ?? []).map((o) => ({
      id: o.id,
      votes: typeof o.votes === 'number' ? o.votes : 0,
    })),
  }
}
