/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { timingSafeEqualString } from '../../supabase/functions/newsletter-autosend/_shared/secrets'
import { isValidWebhookSecret } from '../../supabase/functions/newsletter-autosend/_shared/policy'

// Webhook secrets are compared against caller-supplied headers, so a plain
// `===` leaks how many leading bytes a guess got right through response
// timing. These tests pin both the helper's behaviour and the fact that every
// privileged function actually routes its secret check through it.

// newsletter-autosend compares through its pure policy helper
// (isValidWebhookSecret), which delegates to the same constant-time function;
// the other three call it directly.
const FUNCTIONS = [
  { name: 'send-newsletter', helper: 'timingSafeEqualString(' },
  { name: 'newsletter-autosend', helper: 'isValidWebhookSecret(' },
  { name: 'translate-article', helper: 'timingSafeEqualString(' },
  { name: 'send-push-notification', helper: 'timingSafeEqualString(' },
]

function functionSource(name: string): string {
  return readFileSync(
    resolve(process.cwd(), `supabase/functions/${name}/index.ts`),
    'utf8',
  )
}

describe('timingSafeEqualString', () => {
  it('accepts an exact match only', () => {
    expect(timingSafeEqualString('s3cret-value', 's3cret-value')).toBe(true)
  })

  it('rejects a same-length mismatch at any position', () => {
    const secret = 'abcdefghijklmnop'
    expect(timingSafeEqualString('xbcdefghijklmnop', secret)).toBe(false)
    expect(timingSafeEqualString('abcdefghijklmnoX', secret)).toBe(false)
    expect(timingSafeEqualString('abcdefghijklmno', secret)).toBe(false)
    expect(timingSafeEqualString('abcdefghijklmnopq', secret)).toBe(false)
  })

  it('fails closed on missing or empty input', () => {
    expect(timingSafeEqualString(null, 'secret')).toBe(false)
    expect(timingSafeEqualString(undefined, 'secret')).toBe(false)
    expect(timingSafeEqualString('secret', null)).toBe(false)
    expect(timingSafeEqualString('secret', '')).toBe(false)
    expect(timingSafeEqualString('', '')).toBe(false)
    expect(timingSafeEqualString(null, null)).toBe(false)
  })

  it('compares the whole string instead of short-circuiting', () => {
    const helper = readFileSync(
      resolve(
        process.cwd(),
        'supabase/functions/newsletter-autosend/_shared/secrets.ts',
      ),
      'utf8',
    )
    expect(helper).toMatch(/mismatch \|= /)
    expect(helper).toContain('charCodeAt')
  })
})

describe('autosend policy secret check', () => {
  it('keeps the documented webhook contract', () => {
    expect(isValidWebhookSecret('secret', 'secret')).toBe(true)
    expect(isValidWebhookSecret('s', 'secret')).toBe(false)
    expect(isValidWebhookSecret(null, 'secret')).toBe(false)
    expect(isValidWebhookSecret('secret', '')).toBe(false)
    expect(isValidWebhookSecret('secreu', 'secret')).toBe(false)
  })

  it('delegates to the constant-time helper', () => {
    const policy = readFileSync(
      resolve(
        process.cwd(),
        'supabase/functions/newsletter-autosend/_shared/policy.ts',
      ),
      'utf8',
    )
    expect(policy).toContain('timingSafeEqualString(headerSecret, configuredSecret)')
    expect(policy).not.toMatch(/headerSecret === configuredSecret/)
  })
})

describe('every privileged function compares secrets in constant time', () => {
  for (const { name, helper } of FUNCTIONS) {
    it(`${name} uses a constant-time secret check`, () => {
      const source = functionSource(name)
      expect(source).toContain(helper)
      // No direct comparison of a header value against a secret may remain.
      expect(source).not.toMatch(/headerSecret\s*===\s*webhookSecret/)
      expect(source).not.toMatch(/headerSecret\s*!==\s*webhookSecret/)
      expect(source).not.toMatch(/suppliedSecret\s*===\s*webhookSecret/)
      expect(source).not.toMatch(/suppliedSecret\s*!==\s*webhookSecret/)
      expect(source).not.toMatch(/headerSecret\s*===\s*autosendSecret/)
    })
  }

  it('keeps a single shared implementation so the four copies cannot drift', () => {
    const implementations = new Set(
      FUNCTIONS.map(({ name }) =>
        readFileSync(
          resolve(
            process.cwd(),
            `supabase/functions/${name}/_shared/secrets.ts`,
          ),
          'utf8',
        ),
      ),
    )
    expect(implementations.size).toBe(1)
  })
})
