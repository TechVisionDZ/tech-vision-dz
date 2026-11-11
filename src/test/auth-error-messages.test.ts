import { describe, expect, it } from 'vitest'
import { toArabicAuthError } from '../lib/auth-error-messages'

describe('toArabicAuthError', () => {
  it('translates the errors users hit most', () => {
    expect(toArabicAuthError('Invalid login credentials')).toBe(
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    )
    expect(toArabicAuthError('Email not confirmed')).toBe(
      'حسابك غير مفعّل بعد. افتح رابط التأكيد الذي أرسلناه إلى بريدك.',
    )
    expect(toArabicAuthError('User already registered')).toContain(
      'حساب مسجّل بهذا البريد الإلكتروني',
    )
    expect(toArabicAuthError('email rate limit exceeded')).toContain(
      'محاولات كثيرة',
    )
  })

  it('keeps unrecognized messages and empties untouched', () => {
    expect(toArabicAuthError('Something unexpected')).toBe(
      'Something unexpected',
    )
    expect(toArabicAuthError(null)).toBeNull()
    expect(toArabicAuthError(undefined)).toBeNull()
    expect(toArabicAuthError('')).toBeNull()
  })
})

describe('toArabicAuthError extended provider errors', () => {
  it('translates MFA and recovery failures', () => {
    expect(toArabicAuthError('MFA challenge has expired')).toContain(
      'انتهت صلاحية رمز التحقق',
    )
    expect(toArabicAuthError('Email link is invalid or has expired')).toContain(
      'الرابط غير صالح',
    )
    expect(toArabicAuthError('Unsupported MFA factor')).toContain(
      'غير مدعومة',
    )
    expect(toArabicAuthError('No verified factors')).toContain(
      'لا يوجد عامل تحقق',
    )
  })

  it('translates throttling, weak passwords and network failures', () => {
    expect(
      toArabicAuthError('For security purposes, you can only request this after 42 seconds'),
    ).toContain('لأسباب أمنية')
    expect(toArabicAuthError('Password is too weak')).toContain(
      'كلمة المرور ضعيفة',
    )
    expect(toArabicAuthError('Failed to fetch')).toContain(
      'تعذر الاتصال بالخادم',
    )
  })

  it('still translates plain invalid-email errors only when they stand alone', () => {
    expect(toArabicAuthError('Invalid email')).toBe(
      'البريد الإلكتروني غير صالح.',
    )
    expect(toArabicAuthError('Invalid email or password')).toBe(
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    )
  })
})
