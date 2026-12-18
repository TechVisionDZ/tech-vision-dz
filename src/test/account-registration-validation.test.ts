import { describe, expect, it } from 'vitest'
import { calculateAge, isAtLeastAge, validateRegistrationProfile } from '../lib/registration-profile'
import { getCountryOptions, getRegistrationCountryOptions, isValidCountryCode, ISO_COUNTRY_CODES } from '../lib/countries'
import { validateSignUp } from '../lib/user-auth-utils'
import {
  clearPendingRegistration,
  consumePendingRegistration,
  peekPendingRegistrationProfile,
  stashPendingRegistration,
} from '../lib/registration-pending'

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
      dateOfBirth: '2014-05-13',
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

describe('signup account validation', () => {
  it('accepts valid account details', () => {
    const result = validateSignUp({
      displayName: 'Nesyo',
      email: 'person@example.com',
      password: 'password123',
      confirm: 'password123',
    })
    expect(result.ok).toBe(true)
  })
})

describe('pending registration handoff', () => {
  it('stores a same-browser avatar handoff without consuming it on read', async () => {
    clearPendingRegistration()
    const file = new File(['avatar-bytes'], 'avatar.png', { type: 'image/png' })
    const stashed = await stashPendingRegistration(file, {
      displayName: 'Nesyo',
      gender: 'male',
      countryCode: 'DZ',
      dateOfBirth: '2000-01-01',
    })

    expect(stashed).toBe(true)
    expect(peekPendingRegistrationProfile()?.displayName).toBe('Nesyo')

    const pending = await consumePendingRegistration()
    expect(pending?.profile.countryCode).toBe('DZ')
    expect(pending?.file.name).toBe('avatar.png')

    clearPendingRegistration()
    expect(peekPendingRegistrationProfile()).toBeNull()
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

  it('registration country list includes AE, MA, IL, EH and keeps Palestine PS in all languages', () => {
    for (const lang of ['arq', 'ar', 'en', 'fr', 'ru'] as const) {
      const regCountries = getRegistrationCountryOptions(lang)
      const codes = regCountries.map((c) => c.code)
      for (const code of ['AE', 'MA', 'IL', 'EH']) {
        expect(codes).toContain(code)
        const country = regCountries.find((c) => c.code === code)
        expect(country?.name).toBeTruthy()
        expect(country?.name).not.toBe(code)
        expect(country?.flag).toBeTruthy()
      }
      expect(codes).toContain('PS')
      expect(new Set(codes).size).toBe(codes.length)
      expect(codes.length).toBe(ISO_COUNTRY_CODES.length)

      const ps = regCountries.find((c) => c.code === 'PS')
      expect(ps).toBeDefined()
      if (lang === 'ar' || lang === 'arq') {
        expect(ps?.name).toBe('فلسطين')
      } else if (lang === 'en' || lang === 'fr') {
        expect(ps?.name).toBe('Palestine')
      } else if (lang === 'ru') {
        expect(ps?.name).toBe('Палестина')
      }
    }
  })

  it('does not mutate the shared country cache when building registration options', () => {
    const before = getCountryOptions('ar').find((c) => c.code === 'PS')?.name
    getRegistrationCountryOptions('ar')
    const after = getCountryOptions('ar').find((c) => c.code === 'PS')?.name
    expect(after).toBe(before)
  })
})

describe('age helper', () => {
  it('isAtLeastAge works', () => {
    const now = new Date('2026-05-13T00:00:00Z')
    expect(isAtLeastAge('2013-05-13', 13, now)).toBe(true)
    expect(isAtLeastAge('2013-05-14', 13, now)).toBe(false)
  })
})
