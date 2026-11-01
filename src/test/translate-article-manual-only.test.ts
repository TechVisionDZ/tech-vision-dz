import { describe, expect, it } from 'vitest'
import {
  MANUAL_ONLY_ERROR,
  isAutoTranslatable,
  isManualOnly,
  manualOnlyJobUpdate,
} from '../../supabase/functions/translate-article/_shared/manual-only'
import edgeFunctionSource from '../../supabase/functions/translate-article/index.ts?raw'

describe('manual-only language predicate', () => {
  it('treats is_auto_translate = false as manual-only', () => {
    expect(isManualOnly({ is_auto_translate: false })).toBe(true)
    expect(isAutoTranslatable({ is_auto_translate: false })).toBe(false)
  })

  it('keeps automatic languages eligible', () => {
    expect(isManualOnly({ is_auto_translate: true })).toBe(false)
    expect(isAutoTranslatable({ is_auto_translate: true })).toBe(true)
  })

  it('treats a missing flag as automatic for backward compatibility', () => {
    expect(isManualOnly({})).toBe(false)
    expect(isAutoTranslatable({ is_auto_translate: null })).toBe(true)
  })
})

describe('manual-only job handling', () => {
  it('marks non-completed jobs skipped so the sweep stops retrying them', () => {
    for (const status of [
      'pending',
      'failed',
      'outdated',
      'translating',
      'skipped',
    ]) {
      expect(manualOnlyJobUpdate({ status })).toEqual({
        status: 'skipped',
        error_message: MANUAL_ONLY_ERROR,
      })
    }
  })

  it('never rewrites a completed job (manual translation stays intact)', () => {
    expect(manualOnlyJobUpdate({ status: 'completed' })).toBeNull()
  })
})

describe('edge function enforces manual-only before the provider', () => {
  it('selects is_auto_translate for target languages', () => {
    expect(edgeFunctionSource).toMatch(
      /select\('code, name, native_name, is_rtl, is_primary, is_active, is_auto_translate'\)/,
    )
  })

  it('checks the manual-only flag before claiming a job and calling the provider', () => {
    const manualGate = edgeFunctionSource.indexOf('isManualOnly(language)')
    const claim = edgeFunctionSource.indexOf(
      'await claimJob(context, job, force)',
    )
    const providerCall = edgeFunctionSource.indexOf('provider.translate(')

    expect(manualGate).toBeGreaterThan(-1)
    expect(claim).toBeGreaterThan(manualGate)
    expect(providerCall).toBeGreaterThan(manualGate)
  })

  it('skips the job without touching article_translations', () => {
    const skipStart = edgeFunctionSource.indexOf('function skipManualOnlyJob')
    const skipEnd = edgeFunctionSource.indexOf(
      'async function processJob',
      skipStart,
    )

    expect(skipStart).toBeGreaterThan(-1)
    expect(skipEnd).toBeGreaterThan(skipStart)

    const skipBody = edgeFunctionSource.slice(skipStart, skipEnd)
    expect(skipBody).toContain("from('translation_jobs')")
    expect(skipBody).not.toContain('article_translations')
  })

  it('loads pending and failed jobs so pre-existing Russian jobs are covered', () => {
    expect(edgeFunctionSource).toContain('status.in.(pending,failed)')
  })
})
