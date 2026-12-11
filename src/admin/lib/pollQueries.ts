import { supabase } from '../../lib/supabase/client'
import { getAdminLanguages, type AdminLanguage } from './adminQueries'

export type { AdminLanguage }

export type PollStatus = 'draft' | 'published' | 'archived'

export interface PollTranslationInput {
  language_code: string
  question: string
}

export interface PollOptionInput {
  id?: string
  sort_order: number
  translations: { language_code: string; label: string }[]
}

export interface PollSaveInput {
  id?: string
  status: PollStatus
  starts_at: string | null
  ends_at: string | null
  translations: PollTranslationInput[]
  options: PollOptionInput[]
}

export interface AdminPollOption {
  id: string
  sort_order: number
  votes: number
  labels: Record<string, string>
}

export interface AdminPoll {
  id: string
  status: PollStatus
  starts_at: string | null
  ends_at: string | null
  created_at: string
  updated_at: string
  questions: Record<string, string>
  options: AdminPollOption[]
}

interface PollRow {
  id: string
  status: PollStatus
  starts_at: string | null
  ends_at: string | null
  created_at: string
  updated_at: string
  poll_translations: { language_code: string; question: string }[]
  poll_options: {
    id: string
    sort_order: number
    poll_option_translations: { language_code: string; label: string }[]
  }[]
}

function toMap(rows: { language_code: string }[], key: string): Record<string, string> {
  const map: Record<string, string> = {}
  for (const row of rows as unknown as Record<string, string>[]) {
    map[row.language_code] = String(row[key] ?? '')
  }
  return map
}

export async function getPollLanguages(): Promise<AdminLanguage[]> {
  return getAdminLanguages()
}

export async function getAdminPolls(): Promise<AdminPoll[]> {
  const [{ data, error }, { data: voteRows, error: voteError }] = await Promise.all([
    supabase
      .from('polls')
      .select(
        `id, status, starts_at, ends_at, created_at, updated_at,
         poll_translations ( language_code, question ),
         poll_options ( id, sort_order, poll_option_translations ( language_code, label ) )`,
      )
      .order('created_at', { ascending: false }),
    supabase.from('poll_votes').select('option_id'),
  ])

  if (error) throw error
  if (voteError) throw voteError

  const voteCounts = new Map<string, number>()
  for (const vote of (voteRows ?? []) as { option_id: string }[]) {
    voteCounts.set(vote.option_id, (voteCounts.get(vote.option_id) ?? 0) + 1)
  }

  return ((data ?? []) as unknown as PollRow[]).map((row) => ({
    id: row.id,
    status: row.status,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    questions: toMap(row.poll_translations, 'question'),
    options: (row.poll_options ?? [])
      .map((option) => ({
        id: option.id,
        sort_order: option.sort_order,
        votes: voteCounts.get(option.id) ?? 0,
        labels: toMap(option.poll_option_translations, 'label'),
      }))
      .sort((a, b) => a.sort_order - b.sort_order),
  }))
}

function assertCodes(codes: string[]): void {
  const re = /^[a-z]{2,3}$/
  if (!codes.every((code) => re.test(code))) {
    throw new Error('Invalid language code')
  }
}

export async function savePoll(input: PollSaveInput): Promise<string> {
  const questionCodes = input.translations.map((t) => t.language_code)
  assertCodes(questionCodes)
  if (input.translations.some((t) => t.question.trim().length === 0)) {
    throw new Error('every-question-required')
  }
  const validOptions = input.options.filter((option) =>
    option.translations.every((t) => t.label.trim().length > 0),
  )
  if (validOptions.length < 2) {
    throw new Error('at-least-two-options')
  }
  if (input.starts_at && input.ends_at && new Date(input.ends_at) <= new Date(input.starts_at)) {
    throw new Error('end-before-start')
  }

  let pollId = input.id
  if (pollId) {
    const { error } = await supabase
      .from('polls')
      .update({
        status: input.status,
        starts_at: input.starts_at,
        ends_at: input.ends_at,
      })
      .eq('id', pollId)
    if (error) throw error
  } else {
    const { data, error } = await supabase
      .from('polls')
      .insert({
        status: input.status,
        starts_at: input.starts_at,
        ends_at: input.ends_at,
      })
      .select('id')
      .single()
    if (error) throw error
    pollId = data.id
  }

  const { error: translationError } = await supabase
    .from('poll_translations')
    .upsert(
      input.translations.map((t) => ({
        poll_id: pollId,
        language_code: t.language_code,
        question: t.question.trim(),
      })),
      { onConflict: 'poll_id,language_code' },
    )
  if (translationError) throw translationError

  const existingIds = new Set<string>()
  const { data: existing, error: existingError } = await supabase
    .from('poll_options')
    .select('id')
    .eq('poll_id', pollId)
  if (existingError) throw existingError
  for (const row of (existing ?? []) as { id: string }[]) existingIds.add(row.id)

  const keptIds: string[] = []
  for (const option of validOptions) {
    let optionId = option.id
    if (optionId && existingIds.has(optionId)) {
      const { error } = await supabase
        .from('poll_options')
        .update({ sort_order: option.sort_order })
        .eq('id', optionId)
      if (error) throw error
    } else {
      const { data, error } = await supabase
        .from('poll_options')
        .insert({ poll_id: pollId, sort_order: option.sort_order })
        .select('id')
        .single()
      if (error) throw error
      optionId = data.id
    }
    const savedOptionId = optionId
    if (!savedOptionId) throw new Error('option-id-missing')
    keptIds.push(savedOptionId)

    const { error: labelError } = await supabase
      .from('poll_option_translations')
      .upsert(
        option.translations.map((t) => ({
          option_id: savedOptionId,
          language_code: t.language_code,
          label: t.label.trim(),
        })),
        { onConflict: 'option_id,language_code' },
      )
    if (labelError) throw labelError
  }

  const removed = [...existingIds].filter((id) => !keptIds.includes(id))
  if (removed.length > 0) {
    const { error } = await supabase.from('poll_options').delete().in('id', removed)
    if (error) throw error
  }

  if (!pollId) throw new Error('poll-id-missing')
  return pollId
}

export async function setPollStatus(id: string, status: PollStatus): Promise<void> {
  const { error } = await supabase.from('polls').update({ status }).eq('id', id)
  if (error) throw error
}

export async function deletePoll(id: string): Promise<void> {
  const { error } = await supabase.from('polls').delete().eq('id', id)
  if (error) throw error
}
