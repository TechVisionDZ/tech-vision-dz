import { describe, expect, it } from 'vitest'
import migration0074 from '../../supabase/migrations/0074_russian_manual_language.sql?raw'

// ---------------------------------------------------------------------------
// Structural contract test for migration 0074 (manual Russian language).
//
// Russian must be:
//   - registered as an active, non-primary, LTR language at sort_order 40;
//   - marked manual-only via languages.is_auto_translate = false;
//   - excluded from BOTH automatic queue triggers;
//   - never backfilled and never given a translation job by this migration.
//
// Existing languages must stay on the automatic path: the new column defaults
// to true and no other language row is updated.
//
// NOTE: This is structural coverage. Live verification against a real
// Supabase project is not exercised here.
// ---------------------------------------------------------------------------

const re = (pattern: string, flags = 'i') => new RegExp(pattern, flags)

function functionBody(name: string): string {
  const match = migration0074.match(
    re(
      `create\\s+or\\s+replace\\s+function\\s+public\\.${name}\\(\\)[\\s\\S]*?as\\s+\\$\\$([\\s\\S]*?)\\$\\$;`,
    ),
  )
  return match?.[1] ?? ''
}

// Everything outside `as $$ ... $$;` bodies, so we can prove the migration
// itself does not enqueue or delete any job.
const outsideFunctionBodies = migration0074.replace(
  /as\s+\$\$[\s\S]*?\$\$;/gi,
  '',
)

describe('migration 0074 manual Russian language contract', () => {
  it('adds the manual-only marker with a safe automatic default', () => {
    expect(
      re(
        'alter\\s+table\\s+public\\.languages\\s+add\\s+column\\s+if\\s+not\\s+exists\\s+is_auto_translate\\s+boolean\\s+not\\s+null\\s+default\\s+true',
      ).test(migration0074),
    ).toBe(true)
  })

  it('registers Russian as active, non-primary, LTR, sort_order 40, manual-only', () => {
    expect(
      re(
        "insert\\s+into\\s+public\\.languages\\s*\\([\\s\\S]*?\\)\\s*values\\s*\\(\\s*'ru'\\s*,\\s*'Russian'\\s*,\\s*'Русский'\\s*,\\s*false\\s*,\\s*false\\s*,\\s*true\\s*,\\s*40\\s*,\\s*false\\s*\\)",
      ).test(migration0074),
    ).toBe(true)
    expect(
      re('on\\s+conflict\\s*\\(\\s*code\\s*\\)\\s+do\\s+update').test(
        migration0074,
      ),
    ).toBe(true)
    expect(
      re('is_auto_translate\\s*=\\s*excluded\\.is_auto_translate').test(
        migration0074,
      ),
    ).toBe(true)
  })

  it('does not rewrite any other language row', () => {
    expect(re('^\\s*update\\s+public\\.languages', 'im').test(migration0074)).toBe(
      false,
    )
    expect(
      re("is_auto_translate\\s*=\\s*false\\s+where\\s+code\\s*<>\\s*'ru'").test(
        migration0074,
      ),
    ).toBe(false)
  })

  it('recreates both queue triggers as hardened SECURITY DEFINER functions', () => {
    expect(
      (
        migration0074.match(
          re(
            "language\\s+plpgsql\\s+security\\s+definer\\s+set\\s+search_path\\s*=\\s*''",
            'gi',
          ),
        ) ?? []
        ).length,
    ).toBe(2)
  })

  it('excludes manual-only languages from the publish queue', () => {
    const body = functionBody('queue_translations_on_publish')
    expect(body).not.toBe('')
    expect(re('l\\.is_auto_translate\\s*=\\s*true').test(body)).toBe(true)
    expect(re('l\\.is_active\\s*=\\s*true').test(body)).toBe(true)
    expect(re('l\\.code\\s*<>\\s*v_primary').test(body)).toBe(true)
  })

  it('excludes manual-only languages from outdated marking and re-queueing', () => {
    const body = functionBody('mark_translations_outdated')
    expect(body).not.toBe('')
    // article_translations outdated update, job re-queue update, missing-job insert
    expect((body.match(/is_auto_translate\s*=\s*true/gi) ?? []).length).toBe(3)
  })

  it('does not backfill jobs or touch existing jobs outside the trigger bodies', () => {
    expect(
      re('insert\\s+into\\s+public\\.translation_jobs').test(
        outsideFunctionBodies,
      ),
    ).toBe(false)
    expect(re('cross\\s+join\\s+public\\.languages').test(migration0074)).toBe(
      false,
    )
    expect(re('delete\\s+from\\s+public\\.translation_jobs').test(migration0074)).toBe(
      false,
    )
  })
})
