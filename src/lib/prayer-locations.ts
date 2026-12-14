// Curated city list for the prayer-times manual selector and for turning the
// Cloudflare country header into a representative location. Coordinates are
// city-centre approximations; the calculation does not need more precision.

export type PrayerLanguage = 'ar' | 'en' | 'fr' | 'ru'

export interface PrayerCity {
  id: string
  countryCode: string
  timeZone: string
  latitude: number
  longitude: number
  names: Record<PrayerLanguage, string>
}

export const PRAYER_CITIES: PrayerCity[] = [
  {
    id: 'dz-algiers',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 36.7538,
    longitude: 3.0588,
    names: { ar: 'الجزائر العاصمة', en: 'Algiers', fr: 'Alger', ru: 'Алжир' },
  },
  {
    id: 'dz-oran',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 35.6969,
    longitude: -0.6331,
    names: { ar: 'وهران', en: 'Oran', fr: 'Oran', ru: 'Оран' },
  },
  {
    id: 'dz-constantine',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 36.365,
    longitude: 6.6147,
    names: { ar: 'قسنطينة', en: 'Constantine', fr: 'Constantine', ru: 'Константина' },
  },
  {
    id: 'dz-annaba',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 36.9,
    longitude: 7.7667,
    names: { ar: 'عنابة', en: 'Annaba', fr: 'Annaba', ru: 'Аннаба' },
  },
  {
    id: 'dz-setif',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 36.1898,
    longitude: 5.4108,
    names: { ar: 'سطيف', en: 'Sétif', fr: 'Sétif', ru: 'Сетиф' },
  },
  {
    id: 'dz-ouargla',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 31.9494,
    longitude: 5.3255,
    names: { ar: 'ورقلة', en: 'Ouargla', fr: 'Ouargla', ru: 'Уаргла' },
  },
  {
    id: 'dz-tamanrasset',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 22.785,
    longitude: 5.5228,
    names: { ar: 'تمنراست', en: 'Tamanrasset', fr: 'Tamanrasset', ru: 'Таманрассет' },
  },
  {
    id: 'dz-ghardaia',
    countryCode: 'DZ',
    timeZone: 'Africa/Algiers',
    latitude: 32.4909,
    longitude: 3.6735,
    names: { ar: 'غرداية', en: 'Ghardaïa', fr: 'Ghardaïa', ru: 'Гардая' },
  },
  {
    id: 'fr-paris',
    countryCode: 'FR',
    timeZone: 'Europe/Paris',
    latitude: 48.8566,
    longitude: 2.3522,
    names: { ar: 'باريس', en: 'Paris', fr: 'Paris', ru: 'Париж' },
  },
  {
    id: 'fr-marseille',
    countryCode: 'FR',
    timeZone: 'Europe/Paris',
    latitude: 43.2965,
    longitude: 5.3698,
    names: { ar: 'مرسيليا', en: 'Marseille', fr: 'Marseille', ru: 'Марсель' },
  },
  {
    id: 'fr-lyon',
    countryCode: 'FR',
    timeZone: 'Europe/Paris',
    latitude: 45.764,
    longitude: 4.8357,
    names: { ar: 'ليون', en: 'Lyon', fr: 'Lyon', ru: 'Лион' },
  },
  {
    id: 'fr-toulouse',
    countryCode: 'FR',
    timeZone: 'Europe/Paris',
    latitude: 43.6047,
    longitude: 1.4442,
    names: { ar: 'تولوز', en: 'Toulouse', fr: 'Toulouse', ru: 'Тулуза' },
  },
  {
    id: 'fr-lille',
    countryCode: 'FR',
    timeZone: 'Europe/Paris',
    latitude: 50.6292,
    longitude: 3.0573,
    names: { ar: 'ليل', en: 'Lille', fr: 'Lille', ru: 'Лилль' },
  },
  {
    id: 'ru-moscow',
    countryCode: 'RU',
    timeZone: 'Europe/Moscow',
    latitude: 55.7558,
    longitude: 37.6173,
    names: { ar: 'موسكو', en: 'Moscow', fr: 'Moscou', ru: 'Москва' },
  },
  {
    id: 'ru-saint-petersburg',
    countryCode: 'RU',
    timeZone: 'Europe/Moscow',
    latitude: 59.9311,
    longitude: 30.3609,
    names: {
      ar: 'سانت بطرسبرغ',
      en: 'Saint Petersburg',
      fr: 'Saint-Pétersbourg',
      ru: 'Санкт-Петербург',
    },
  },
  {
    id: 'ru-kazan',
    countryCode: 'RU',
    timeZone: 'Europe/Moscow',
    latitude: 55.8304,
    longitude: 49.0661,
    names: { ar: 'قازان', en: 'Kazan', fr: 'Kazan', ru: 'Казань' },
  },
  {
    id: 'ru-makhachkala',
    countryCode: 'RU',
    timeZone: 'Europe/Moscow',
    latitude: 42.9764,
    longitude: 47.5024,
    names: {
      ar: 'محج قلعة',
      en: 'Makhachkala',
      fr: 'Makhatchkala',
      ru: 'Махачкала',
    },
  },
  {
    id: 'ma-casablanca',
    countryCode: 'MA',
    timeZone: 'Africa/Casablanca',
    latitude: 33.5731,
    longitude: -7.5898,
    names: { ar: 'الدار البيضاء', en: 'Casablanca', fr: 'Casablanca', ru: 'Касабланка' },
  },
  {
    id: 'ma-rabat',
    countryCode: 'MA',
    timeZone: 'Africa/Casablanca',
    latitude: 34.0209,
    longitude: -6.8416,
    names: { ar: 'الرباط', en: 'Rabat', fr: 'Rabat', ru: 'Рабат' },
  },
  {
    id: 'tn-tunis',
    countryCode: 'TN',
    timeZone: 'Africa/Tunis',
    latitude: 36.8065,
    longitude: 10.1815,
    names: { ar: 'تونس', en: 'Tunis', fr: 'Tunis', ru: 'Тунис' },
  },
  {
    id: 'eg-cairo',
    countryCode: 'EG',
    timeZone: 'Africa/Cairo',
    latitude: 30.0444,
    longitude: 31.2357,
    names: { ar: 'القاهرة', en: 'Cairo', fr: 'Le Caire', ru: 'Каир' },
  },
  {
    id: 'ae-dubai',
    countryCode: 'AE',
    timeZone: 'Asia/Dubai',
    latitude: 25.2048,
    longitude: 55.2708,
    names: { ar: 'دبي', en: 'Dubai', fr: 'Dubaï', ru: 'Дубай' },
  },
  {
    id: 'sa-riyadh',
    countryCode: 'SA',
    timeZone: 'Asia/Riyadh',
    latitude: 24.7136,
    longitude: 46.6753,
    names: { ar: 'الرياض', en: 'Riyadh', fr: 'Riyad', ru: 'Эр-Рияд' },
  },
  {
    id: 'tr-istanbul',
    countryCode: 'TR',
    timeZone: 'Europe/Istanbul',
    latitude: 41.0082,
    longitude: 28.9784,
    names: { ar: 'إسطنبول', en: 'Istanbul', fr: 'Istanbul', ru: 'Стамбул' },
  },
  {
    id: 'gb-london',
    countryCode: 'GB',
    timeZone: 'Europe/London',
    latitude: 51.5074,
    longitude: -0.1278,
    names: { ar: 'لندن', en: 'London', fr: 'Londres', ru: 'Лондон' },
  },
  {
    id: 'be-brussels',
    countryCode: 'BE',
    timeZone: 'Europe/Brussels',
    latitude: 50.8503,
    longitude: 4.3517,
    names: { ar: 'بروكسل', en: 'Brussels', fr: 'Bruxelles', ru: 'Брюссель' },
  },
  {
    id: 'ca-montreal',
    countryCode: 'CA',
    timeZone: 'America/Toronto',
    latitude: 45.5019,
    longitude: -73.5674,
    names: { ar: 'مونتريال', en: 'Montreal', fr: 'Montréal', ru: 'Монреаль' },
  },
  {
    id: 'de-berlin',
    countryCode: 'DE',
    timeZone: 'Europe/Berlin',
    latitude: 52.52,
    longitude: 13.405,
    names: { ar: 'برلين', en: 'Berlin', fr: 'Berlin', ru: 'Берлин' },
  },
]

export function cityName(city: PrayerCity, language: PrayerLanguage): string {
  return city.names[language] ?? city.names.en
}

export function findCityById(id: string): PrayerCity | null {
  return PRAYER_CITIES.find((city) => city.id === id) ?? null
}

export function findCityByCountry(countryCode: string | null): PrayerCity | null {
  if (!countryCode) {
    return null
  }
  return PRAYER_CITIES.find((city) => city.countryCode === countryCode) ?? null
}

const INTL_LOCALE: Record<PrayerLanguage, string> = {
  ar: 'ar',
  en: 'en',
  fr: 'fr',
  ru: 'ru',
}

export function countryDisplayName(
  countryCode: string | null,
  language: PrayerLanguage,
): string | null {
  if (!countryCode) {
    return null
  }
  try {
    const names = new Intl.DisplayNames([INTL_LOCALE[language]], {
      type: 'region',
    })
    return names.of(countryCode) ?? countryCode
  } catch {
    return countryCode
  }
}
