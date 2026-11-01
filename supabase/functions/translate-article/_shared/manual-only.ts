// Manual-only language gate.
//
// Russian ('ru') is registered with languages.is_auto_translate = false. The
// database triggers already stop new jobs from being queued for it, but a job
// may still exist from before the language was marked manual-only, and the
// function can be invoked directly. The Edge Function therefore re-checks the
// flag itself, before claiming a job or calling any AI provider.

export const MANUAL_ONLY_ERROR =
  'Manual-only language: automatic translation is disabled.'

export interface AutoTranslateFlag {
  is_auto_translate?: boolean | null
}

// A language is auto-translatable unless the registry explicitly disables it.
// Missing/null is treated as automatic so behaviour is unchanged on databases
// that predate migration 0074 (the column is then absent from the select).
export function isAutoTranslatable(language: AutoTranslateFlag): boolean {
  return language.is_auto_translate !== false
}

export function isManualOnly(language: AutoTranslateFlag): boolean {
  return !isAutoTranslatable(language)
}

export interface ManualOnlyJobState {
  status: string
}

// Decides how to record a manual-only job. Completed jobs are left untouched
// (the translation may have been authored manually). Any other status is
// marked 'skipped' so the sweep stops retrying it. The payload only targets
// translation_jobs — manually authored article_translations rows are never
// modified.
export function manualOnlyJobUpdate(
  job: ManualOnlyJobState,
): { status: 'skipped'; error_message: string } | null {
  if (job.status === 'completed') {
    return null
  }
  return { status: 'skipped', error_message: MANUAL_ONLY_ERROR }
}
