export interface RegistrationProfileInput {
  displayName: string;
  gender: string;
  countryCode: string;
  dateOfBirth: string;
  hasAvatar: boolean;
}

export type RegistrationProfileValidation =
  | { ok: true; displayName: string; gender: string; countryCode: string; dateOfBirth: string }
  | { ok: false; error: string; field?: string };

const GENDERS = new Set(['male', 'female', 'prefer_not_to_say']);

export function calculateAge(dateOfBirth: string, now = new Date()): number | null {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(dateOfBirth);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  let age = now.getUTCFullYear() - year;
  const beforeBirthday =
    now.getUTCMonth() + 1 < month ||
    (now.getUTCMonth() + 1 === month && now.getUTCDate() < day);
  if (beforeBirthday) age -= 1;
  return age;
}

export function isAtLeastAge(dateOfBirth: string, minAge: number, now = new Date()): boolean {
  const age = calculateAge(dateOfBirth, now);
  return age !== null && age >= minAge;
}

export function validateRegistrationProfile(
  input: RegistrationProfileInput,
  now = new Date(),
): RegistrationProfileValidation {
  const displayName = input.displayName.trim();
  if (!displayName || displayName.length > 80) {
    return { ok: false, field: 'displayName', error: 'يرجى إدخال اسم معروض صالح (من 1 إلى 80 حرفًا).' };
  }

  if (!input.gender || !GENDERS.has(input.gender)) {
    return { ok: false, field: 'gender', error: 'يرجى اختيار الجنس.' };
  }

  const countryCode = input.countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return { ok: false, field: 'countryCode', error: 'يرجى اختيار الدولة.' };
  }

  const dateOfBirth = input.dateOfBirth.trim();
  const age = calculateAge(dateOfBirth, now);
  if (age === null) {
    return { ok: false, field: 'dateOfBirth', error: 'يرجى إدخال تاريخ ميلاد صحيح.' };
  }

  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dob = new Date(dateOfBirth + 'T00:00:00Z');
  if (dob > todayUtc) {
    return { ok: false, field: 'dateOfBirth', error: 'لا يمكن أن يكون تاريخ الميلاد في المستقبل.' };
  }
  if (age < 13) {
    return { ok: false, field: 'dateOfBirth', error: 'يجب أن يكون عمرك 13 سنة على الأقل للتسجيل.' };
  }

  if (!input.hasAvatar) {
    return { ok: false, field: 'avatar', error: 'صورة الملف الشخصي مطلوبة.' };
  }

  return { ok: true, displayName, gender: input.gender, countryCode, dateOfBirth };
}
