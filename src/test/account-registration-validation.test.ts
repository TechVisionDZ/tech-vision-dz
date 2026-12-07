import { describe, expect, it } from 'vitest'
import { calculateAge, isAtLeastAge, validateRegistrationProfile } from '../lib/registration-profile'
import { getCountryOptions, isValidCountryCode, ISO_COUNTRY_CODES } from '../lib/countries'

describe('registration profile validation', () => {
  const now = new Date('2026-05-13T12:00:00Z')

  it('rejects missing required fields', () => {
    expect(validateRegistrationProfile({ displayName: '', gender: '', countryCode: '', dateOfBirth: '', hasAvatar: false }, now).ok).toBe(false)
  })

  it('rejects users younger than 13', () => {
    const r = validateRegistrationProfile({
      displayName: 'Test',
      gender: 'male',
      countryCode: 'DZ',
      dateOfBirth: '2014-05-13', // turns 12 on 2026-05-13
      hasAvatar: true,
    }, now)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toContain('13')
  })

  it('accepts users who are exactly 13 years old', () => {
    const r = validateRegistrationProfile({
      displayName: 'Test',
      gender: 'female',
      countryCode: 'DZ',
      dateOfBirth: '2013-05-13',
      hasAvatar: true,
    }, now)
    expect(r.ok).toBe(true)
  })

  it('rejects future birth dates', () => {
    const r = validateRegistrationProfile({
      displayName: 'Test',
      gender: 'prefer_not_to_say',
      countryCode: 'US',
      dateOfBirth: '2027-01-01',
      hasAvatar: true,
    }, now)
    expect(r.ok).toBe(false)
  })

  it('calculates age using full date', () => {
    expect(calculateAge('2013-05-14', now)).toBe(12)
    expect(calculateAge('2013-05-13', now)).toBe(13)
    expect(calculateAge('2013-05-12', now)).toBe(13)
  })

  it('requires avatar', () => {
    const r = validateRegistrationProfile({
      displayName: 'Test',
      gender: 'male',
      countryCode: 'FR',
      dateOfBirth: '2000-01-01',
      hasAvatar: false,
    }, now)
    expect(r.ok).toBe(false)
  })
})

describe('countries', () => {
  it('includes all ISO codes and common countries', () => {
    expect(ISO_COUNTRY_CODES.length).toBeGreaterThanOrEqual(249)
    expect(isValidCountryCode('DZ')).toBe(true)
    expect(isValidCountryCode('US')).toBe(true)
    expect(isValidCountryCode('PS')).toBe(true)
  })

  it('returns localized options with flags', () => {
    const options = getCountryOptions('en')
    const dz = options.find((o) => o.code === 'DZ')
    expect(dz?.name.toLowerCase()).toContain('algeria')
    expect(dz?.flag).toBeTruthy()
  })
})

describe('age helper', () => {
  it('isAtLeastAge works', () => {
    const now = new Date('2026-05-13T00:00:00Z')
    expect(isAtLeastAge('2013-05-13', 13, now)).toBe(true)
    expect(isAtLeastAge('2013-05-14', 13, now)).toBe(false)
  })
})
