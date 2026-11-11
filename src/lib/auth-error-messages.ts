// Arabic copy for the Supabase Auth errors users actually hit. The auth calls
// keep returning the provider's raw message; this only translates what the
// forms display, so behaviour and logging are unchanged.
const AUTH_ERROR_PATTERNS: Array<{ test: RegExp; message: string }> = [
  {
    test: /invalid login credentials/i,
    message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  },
  {
    test: /email not confirmed/i,
    message: 'حسابك غير مفعّل بعد. افتح رابط التأكيد الذي أرسلناه إلى بريدك.',
  },
  {
    test: /user already registered|already registered|user already exists/i,
    message: 'يوجد حساب مسجّل بهذا البريد الإلكتروني. جرّب تسجيل الدخول.',
  },
  {
    test: /password should be at least (\d+) characters?/i,
    message: 'كلمة المرور قصيرة جداً.',
  },
  {
    test: /should be different from the old password/i,
    message: 'يجب أن تختلف كلمة المرور الجديدة عن الحالية.',
  },
  {
    test: /email rate limit|rate limit exceeded|too many requests|too many attempts/i,
    message: 'محاولات كثيرة في وقت قصير. انتظر قليلاً ثم أعد المحاولة.',
  },
  {
    test: /only request this after (\d+) seconds?/i,
    message: 'لأسباب أمنية، انتظر قليلاً قبل طلب رسالة أخرى.',
  },
  {
    test: /(mfa|challenge|code).*(expired)|expired.*(mfa|challenge|code)/i,
    message: 'انتهت صلاحية رمز التحقق. أعد تسجيل الدخول للمحاولة من جديد.',
  },
  {
    test: /email link is invalid|link.*expired|invalid or has expired/i,
    message: 'الرابط غير صالح أو منتهي الصلاحية. اطلب رابطاً جديداً.',
  },
  {
    test: /weak password|password.*too weak/i,
    message: 'كلمة المرور ضعيفة. اختر كلمة مرور أقوى.',
  },
  {
    test: /(invalid credentials|invalid email or password)/i,
    message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  },
  {
    test: /unsupported (mfa|factor)|factor.*not supported/i,
    message: 'طريقة التحقق المطلوبة غير مدعومة في هذا الحساب.',
  },
  {
    test: /failed to fetch|network ?error|networkrequestfailed|load failed/i,
    message: 'تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وأعد المحاولة.',
  },
  {
    test: /user not found/i,
    message: 'لا يوجد حساب بهذا البريد الإلكتروني.',
  },
  {
    test: /^invalid email( address)?\.?$/i,
    message: 'البريد الإلكتروني غير صالح.',
  },
  {
    test: /invalid (totp|mfa|otp) code|invalid code/i,
    message: 'رمز التحقق غير صحيح.',
  },
  {
    test: /no (verified|enrolled)? ?(totp|mfa|factor)|factor.*not found/i,
    message: 'لا يوجد عامل تحقق بخطوتين مفعّل لهذا الحساب.',
  },
  {
    test: /auth session missing|jwt expired|invalid claim|session_not_found/i,
    message: 'انتهت صلاحية الجلسة. أعد فتح الرابط من البريد الإلكتروني.',
  },
  {
    test: /signups? not allowed|email signups are disabled/i,
    message: 'إنشاء الحسابات بالبريد الإلكتروني متوقف حالياً.',
  },
]

export function toArabicAuthError(
  message: string | null | undefined,
): string | null {
  if (!message) {
    return null
  }
  const match = AUTH_ERROR_PATTERNS.find((pattern) => pattern.test.test(message))
  return match ? match.message : message
}
