import { describe, expect, it } from 'vitest'
import { resolveLoginDestination, resolveRedirectDestination } from '../lib/auth-aal'

describe('resolveRedirectDestination', () => {
  it('allows safe internal paths', () => {
    expect(resolveRedirectDestination({ from: '/go/release/tech-vision-dz-android' }, new URLSearchParams(), '/account')).toBe('/go/release/tech-vision-dz-android')
  })
  it('rejects external urls', () => {
    expect(resolveRedirectDestination({ from: 'https://evil.example' }, new URLSearchParams(), '/account')).toBe('/account')
  })
  it('rejects protocol-relative urls', () => {
    expect(resolveRedirectDestination({ from: '//evil.example' }, new URLSearchParams(), '/account')).toBe('/account')
  })
})

describe('resolveLoginDestination', () => {
  it('sends admins to admin and users to account', () => {
    expect(resolveLoginDestination(true)).toBe('/admin')
    expect(resolveLoginDestination(false)).toBe('/account')
  })
})
