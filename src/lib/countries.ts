export const GENDER_OPTIONS = [
  { value: 'male', label: 'ذكر' },
  { value: 'female', label: 'أنثى' },
  { value: 'prefer_not_to_say', label: 'أفضل عدم الذكر' },
] as const;

export type GenderValue = (typeof GENDER_OPTIONS)[number]['value'];

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

// ISO 3166-1 alpha-2 codes (complete set). Names are resolved via Intl.DisplayNames.
export const ISO_COUNTRY_CODES: string[] = [
  'AF','AX','AL','DZ','AS','AD','AO','AI','AQ','AG','AR','AM','AW','AU','AT','AZ',
  'BS','BH','BD','BB','BY','BE','BZ','BJ','BM','BT','BO','BQ','BA','BW','BV','BR',
  'IO','BN','BG','BF','BI','CV','KH','CM','CA','KY','CF','TD','CL','CN','CX','CC',
  'CO','KM','CG','CD','CK','CR','CI','HR','CU','CW','CY','CZ','DK','DJ','DM','DO',
  'EC','EG','SV','GQ','ER','EE','SZ','ET','FK','FO','FJ','FI','FR','GF','PF','TF',
  'GA','GM','GE','DE','GH','GI','GR','GL','GD','GP','GU','GT','GG','GN','GW','GY',
  'HT','HM','VA','HN','HK','HU','IS','IN','ID','IR','IQ','IE','IM','IL','IT','JM',
  'JP','JE','JO','KZ','KE','KI','KP','KR','KW','KG','LA','LV','LB','LS','LR','LY',
  'LI','LT','LU','MO','MG','MW','MY','MV','ML','MT','MH','MQ','MR','MU','YT','MX',
  'FM','MD','MC','MN','ME','MS','MA','MZ','MM','NA','NR','NP','NL','NC','NZ','NI',
  'NE','NG','NU','NF','MK','MP','NO','OM','PK','PW','PS','PA','PG','PY','PE','PH',
  'PN','PL','PT','PR','QA','RE','RO','RU','RW','BL','SH','KN','LC','MF','PM','VC',
  'WS','SM','ST','SA','SN','RS','SC','SL','SG','SX','SK','SI','SB','SO','ZA','GS',
  'SS','ES','LK','SD','SR','SJ','SE','CH','SY','TW','TJ','TZ','TH','TL','TG','TK',
  'TO','TT','TN','TR','TM','TC','TV','UG','UA','AE','GB','US','UM','UY','UZ','VU',
  'VE','VN','VG','VI','WF','EH','YE','ZM','ZW'
];

function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

function buildCountries(locale: string): CountryOption[] {
  const effectiveLocale = locale === 'arq' ? 'ar' : locale;
  const dn = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames([effectiveLocale, 'en'], { type: 'region' })
    : null;
  const items = ISO_COUNTRY_CODES.map((code) => ({
    code,
    name: dn ? (dn.of(code) ?? code) : code,
    flag: flagEmoji(code),
  }));
  items.sort((a, b) => a.name.localeCompare(b.name, effectiveLocale));
  return items;
}

let cachedLocale = '';
let cached: CountryOption[] = [];

export function getCountryOptions(locale = 'ar'): CountryOption[] {
  if (cachedLocale === locale && cached.length) return cached;
  cachedLocale = locale;
  cached = buildCountries(locale);
  return cached;
}

export function isValidCountryCode(code: string): boolean {
  return ISO_COUNTRY_CODES.includes(code.toUpperCase());
}

export const EXCLUDED_REGISTRATION_COUNTRIES = ['IL', 'AE', 'MA', 'EH'];

function getPalestineName(locale: string): string {
  const norm = locale.toLowerCase().split('-')[0];
  switch (norm) {
    case 'ar':
    case 'arq':
      return 'فلسطين';
    case 'en':
    case 'fr':
      return 'Palestine';
    case 'ru':
      return 'Палестина';
    default:
      return 'Palestine';
  }
}

export function getRegistrationCountryOptions(locale = 'ar'): CountryOption[] {
  const effectiveLocale = locale === 'arq' ? 'ar' : locale;
  const options = getCountryOptions(effectiveLocale);
  const filtered = options.filter(
    (c) => !EXCLUDED_REGISTRATION_COUNTRIES.includes(c.code.toUpperCase())
  );

  const psName = getPalestineName(effectiveLocale);
  const psFlag = flagEmoji('PS');

  const psOpt = filtered.find((c) => c.code === 'PS');
  if (psOpt) {
    psOpt.name = psName;
  } else {
    filtered.push({ code: 'PS', name: psName, flag: psFlag });
  }

  filtered.sort((a, b) => a.name.localeCompare(b.name, effectiveLocale));
  return filtered;
}
