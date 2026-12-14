import type { PrayerLanguage } from './prayer-locations'

export interface PrayerStrings {
  title: string
  eyebrow: string
  subtitle: string
  dateLabel: string
  timezoneLabel: string
  countryLabel: string
  cityLabel: string
  nextPrayer: string
  remaining: string
  modeAuto: string
  modeManual: string
  modeGps: string
  modeLabel: string
  chooseCity: string
  useMyLocation: string
  locating: string
  methodLabel: string
  schoolLabel: string
  loading: string
  retry: string
  errorNetwork: string
  errorTimeout: string
  errorMalformed: string
  errorGeneric: string
  gpsDenied: string
  gpsUnavailable: string
  tomorrow: string
  noLocationTitle: string
  noLocationBody: string
  privacyNote: string
  dataSource: string
  locationDetected: string
  languageLabel: string
  prayers: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', string>
  methods: Record<'MWL' | 'ISNA' | 'Egyptian' | 'UmmAlQura' | 'Karachi', string>
  schools: Record<'standard' | 'hanafi', string>
}

export const PRAYER_STRINGS: Record<PrayerLanguage, PrayerStrings> = {
  ar: {
    title: 'مواقيت الصلاة',
    eyebrow: 'مواقيت الصلاة',
    subtitle: 'أوقات الصلاة حسب موقعك المحلي وطرق الحساب المعتمدة.',
    dateLabel: 'التاريخ',
    timezoneLabel: 'المنطقة الزمنية',
    countryLabel: 'الدولة',
    cityLabel: 'المدينة',
    nextPrayer: 'الصلاة القادمة',
    remaining: 'الوقت المتبقي',
    modeAuto: 'تحديد تلقائي',
    modeManual: 'اختيار يدوي',
    modeGps: 'موقعي الحالي',
    modeLabel: 'طريقة تحديد الموقع',
    chooseCity: 'اختر المدينة',
    useMyLocation: 'استخدم موقعي الحالي',
    locating: 'جارٍ تحديد الموقع…',
    methodLabel: 'طريقة الحساب',
    schoolLabel: 'مذهب العصر',
    loading: 'جارٍ حساب المواقيت…',
    retry: 'إعادة المحاولة',
    errorNetwork: 'تعذر الاتصال بخدمة المواقيت. تحقق من اتصالك ثم أعد المحاولة.',
    errorTimeout: 'استغرق الطلب وقتاً أطول من المتوقع. أعد المحاولة.',
    errorMalformed: 'تعذرت قراءة بيانات المواقيت. أعد المحاولة.',
    errorGeneric: 'تعذر جلب المواقيت الآن. أعد المحاولة.',
    gpsDenied: 'لم يتم السماح بالوصول إلى موقعك. يمكنك اختيار مدينة يدوياً.',
    gpsUnavailable: 'جهازك أو متصفحك لا يدعم تحديد الموقع. اختر مدينة يدوياً.',
    tomorrow: 'غداً',
    noLocationTitle: 'لم نتمكن من تحديد موقعك',
    noLocationBody: 'اختر مدينة من القائمة لعرض مواقيت الصلاة.',
    privacyNote:
      'نستخدم إحداثيات مقربة فقط لحساب المواقيت، ولا نخزّن موقعك على خوادمنا.',
    dataSource: 'المصدر: حساب فلكي عبر AlAdhan',
    locationDetected: 'تم تحديد الموقع تقريبياً حسب اتصالك',
    languageLabel: 'اللغة',
    prayers: {
      fajr: 'الفجر (Al-Fajr / As-Subh)',
      dhuhr: 'الظهر',
      asr: 'العصر',
      maghrib: 'المغرب',
      isha: 'العشاء',
    },
    methods: {
      MWL: 'رابطة العالم الإسلامي',
      ISNA: 'الجمعية الإسلامية لأمريكا الشمالية',
      Egyptian: 'الهيئة المصرية العامة للمساحة',
      UmmAlQura: 'أم القرى (مكة المكرمة)',
      Karachi: 'جامعة العلوم الإسلامية بكراتشي',
    },
    schools: {
      standard: 'الجمهور (الشافعي)',
      hanafi: 'الحنفي',
    },
  },
  en: {
    title: 'Prayer Times',
    eyebrow: 'Prayer Times',
    subtitle: 'Prayer times for your local location and recognised calculation methods.',
    dateLabel: 'Date',
    timezoneLabel: 'Timezone',
    countryLabel: 'Country',
    cityLabel: 'City',
    nextPrayer: 'Next prayer',
    remaining: 'Time remaining',
    modeAuto: 'Auto-detect',
    modeManual: 'Choose manually',
    modeGps: 'My current location',
    modeLabel: 'Location source',
    chooseCity: 'Choose a city',
    useMyLocation: 'Use my current location',
    locating: 'Locating…',
    methodLabel: 'Calculation method',
    schoolLabel: 'Asr convention',
    loading: 'Calculating prayer times…',
    retry: 'Try again',
    errorNetwork: 'Could not reach the prayer-times service. Check your connection and retry.',
    errorTimeout: 'The request took too long. Please try again.',
    errorMalformed: 'The prayer-times data could not be read. Please try again.',
    errorGeneric: 'Prayer times are unavailable right now. Please try again.',
    gpsDenied: 'Location access was not allowed. You can choose a city manually.',
    gpsUnavailable: 'Your device or browser does not support location. Choose a city manually.',
    tomorrow: 'Tomorrow',
    noLocationTitle: 'We could not detect your location',
    noLocationBody: 'Choose a city from the list to see its prayer times.',
    privacyNote:
      'Only rounded coordinates are used for the calculation; your location is not stored on our servers.',
    dataSource: 'Source: astronomical calculation via AlAdhan',
    locationDetected: 'Approximate location detected from your connection',
    languageLabel: 'Language',
    prayers: {
      fajr: 'Fajr (Al-Fajr / As-Subh)',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
    },
    methods: {
      MWL: 'Muslim World League',
      ISNA: 'Islamic Society of North America',
      Egyptian: 'Egyptian General Authority of Survey',
      UmmAlQura: 'Umm al-Qura, Makkah',
      Karachi: 'University of Islamic Sciences, Karachi',
    },
    schools: {
      standard: 'Standard (Shafi’i, Maliki, Hanbali)',
      hanafi: 'Hanafi',
    },
  },
  fr: {
    title: 'Heures de prière',
    eyebrow: 'Heures de prière',
    subtitle: 'Horaires de prière selon votre position locale et les méthodes de calcul reconnues.',
    dateLabel: 'Date',
    timezoneLabel: 'Fuseau horaire',
    countryLabel: 'Pays',
    cityLabel: 'Ville',
    nextPrayer: 'Prochaine prière',
    remaining: 'Temps restant',
    modeAuto: 'Détection automatique',
    modeManual: 'Choix manuel',
    modeGps: 'Ma position actuelle',
    modeLabel: 'Source de localisation',
    chooseCity: 'Choisir une ville',
    useMyLocation: 'Utiliser ma position',
    locating: 'Localisation…',
    methodLabel: 'Méthode de calcul',
    schoolLabel: 'Convention du Asr',
    loading: 'Calcul des horaires…',
    retry: 'Réessayer',
    errorNetwork: 'Impossible de joindre le service des horaires. Vérifiez votre connexion.',
    errorTimeout: 'La requête a pris trop de temps. Veuillez réessayer.',
    errorMalformed: 'Les données des horaires sont illisibles. Veuillez réessayer.',
    errorGeneric: 'Les horaires sont indisponibles pour le moment. Veuillez réessayer.',
    gpsDenied: 'L’accès à la position a été refusé. Vous pouvez choisir une ville manuellement.',
    gpsUnavailable: 'Votre appareil ne prend pas en charge la géolocalisation. Choisissez une ville.',
    tomorrow: 'Demain',
    noLocationTitle: 'Nous n’avons pas pu détecter votre position',
    noLocationBody: 'Choisissez une ville dans la liste pour afficher ses horaires.',
    privacyNote:
      'Seules des coordonnées arrondies servent au calcul ; votre position n’est pas stockée sur nos serveurs.',
    dataSource: 'Source : calcul astronomique via AlAdhan',
    locationDetected: 'Position approximative détectée depuis votre connexion',
    languageLabel: 'Langue',
    prayers: {
      fajr: 'Fajr (Al-Fajr / As-Subh)',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
    },
    methods: {
      MWL: 'Ligue islamique mondiale',
      ISNA: 'Société islamique d’Amérique du Nord',
      Egyptian: 'Autorité égyptienne générale de l’arpentage',
      UmmAlQura: 'Umm al-Qura, La Mecque',
      Karachi: 'Université des sciences islamiques de Karachi',
    },
    schools: {
      standard: 'Standard (chaféite, malékite, hanbalite)',
      hanafi: 'Hanafite',
    },
  },
  ru: {
    title: 'Время намаза',
    eyebrow: 'Время намаза',
    subtitle: 'Время намаза по вашему местоположению и признанным методам расчёта.',
    dateLabel: 'Дата',
    timezoneLabel: 'Часовой пояс',
    countryLabel: 'Страна',
    cityLabel: 'Город',
    nextPrayer: 'Следующий намаз',
    remaining: 'Осталось',
    modeAuto: 'Автоопределение',
    modeManual: 'Выбрать вручную',
    modeGps: 'Моё местоположение',
    modeLabel: 'Источник местоположения',
    chooseCity: 'Выберите город',
    useMyLocation: 'Использовать моё местоположение',
    locating: 'Определение местоположения…',
    methodLabel: 'Метод расчёта',
    schoolLabel: 'Мазхаб для Асра',
    loading: 'Расчёт времени намаза…',
    retry: 'Повторить',
    errorNetwork: 'Не удалось связаться со службой времени намаза. Проверьте подключение.',
    errorTimeout: 'Запрос выполнялся слишком долго. Попробуйте ещё раз.',
    errorMalformed: 'Не удалось прочитать данные о времени намаза. Попробуйте ещё раз.',
    errorGeneric: 'Время намаза сейчас недоступно. Попробуйте ещё раз.',
    gpsDenied: 'Доступ к местоположению не разрешён. Вы можете выбрать город вручную.',
    gpsUnavailable: 'Устройство или браузер не поддерживает геолокацию. Выберите город вручную.',
    tomorrow: 'Завтра',
    noLocationTitle: 'Не удалось определить местоположение',
    noLocationBody: 'Выберите город из списка, чтобы увидеть время намаза.',
    privacyNote:
      'Для расчёта используются только округлённые координаты; ваше местоположение не хранится на наших серверах.',
    dataSource: 'Источник: астрономический расчёт через AlAdhan',
    locationDetected: 'Приблизительное местоположение определено по подключению',
    languageLabel: 'Язык',
    prayers: {
      fajr: 'Фаджр (Al-Fajr / As-Subh)',
      dhuhr: 'Зухр',
      asr: 'Аср',
      maghrib: 'Магриб',
      isha: 'Иша',
    },
    methods: {
      MWL: 'Всемирная мусульманская лига',
      ISNA: 'Исламское общество Северной Америки',
      Egyptian: 'Египетское управление геодезии',
      UmmAlQura: 'Умм аль-Кура, Мекка',
      Karachi: 'Университет исламских наук, Карачи',
    },
    schools: {
      standard: 'Стандартный (шафиитский, маликитский, ханбалитский)',
      hanafi: 'Ханафитский',
    },
  },
}

export function getPrayerStrings(language: PrayerLanguage): PrayerStrings {
  return PRAYER_STRINGS[language]
}
