export type SourceDescriptionLanguage = 'en' | 'fr' | 'ru'

type DescriptionTable = Record<string, string>

// Keyed by the source name used in technologySources.ts. The Arabic copy in
// that file remains the source of truth; these add the other published
// languages without changing any existing entry.
const en: DescriptionTable = {
  GSMArena: 'Mobile phone specifications, reviews and news.',
  'Android Authority': 'Android, phone, app and smart device news.',
  '9to5Google': 'Coverage of Google, Android and related products and services.',
  SamMobile: 'Samsung device, software and update news.',
  Frandroid: 'French technology news, phone and device reviews, and buying guides.',
  XimiTime: 'Xiaomi phone news, HyperOS updates, reviews and leaks.',
  'Huawei Central': 'Huawei news, devices, HarmonyOS updates and reviews.',
  'Android Update Tracker': 'Available Android releases per phone and update arrival dates.',
  'سعودي اندرويد': 'Arabic news about Android, phones, apps and systems.',
  'The Verge': 'Technology, product and digital culture news.',
  TechCrunch: 'Technology company, startup and innovation news.',
  Engadget: 'Device, consumer electronics and technology news.',
  WIRED: 'Technology, science and their impact on society.',
  COMSS: 'Security software, information security, Windows and Android updates.',
  Tunecom: 'Windows guides and news, computer software, digital security and hardware.',
  'أكوا ويب': 'Arabic technology site covering AI, programming, apps, games and reviews.',
  'البوابة التقنية': 'Arabic technology, company and product news.',
  'مجلة عالم التكنولوجيا': 'Arabic magazine covering technology, devices and apps.',
  MacRumors: 'Apple news, product leaks and system update coverage.',
  '9to5Mac': 'Apple news, Mac and iPhone devices, software and services.',
  Reuters: 'International news coverage of companies, economy and technology.',
  Bloomberg: 'Business, market, company and technology news.',
  'Associated Press': 'International news coverage and technology reports.',
  TechPowerUp: 'Graphics card and computer hardware news and reviews.',
  "Tom's Hardware": 'Computer, processor and hardware component news and reviews.',
  VideoCardz: 'Graphics card, GPU and display technology news.',
  Wccftech: 'Hardware, processor, graphics and gaming news and reviews.',
  HotHardware: 'Computer, consumer device and computing technology news and reviews.',
}

const fr: DescriptionTable = {
  GSMArena: 'Fiches techniques, tests et actualités des téléphones mobiles.',
  'Android Authority': 'Actualités Android, téléphones, applications et objets connectés.',
  '9to5Google': 'Couverture de Google, Android et des produits et services associés.',
  SamMobile: 'Actualités des appareils Samsung, de leurs logiciels et mises à jour.',
  Frandroid: 'Actualité technologique française, tests de téléphones et guides d’achat.',
  XimiTime: 'Actualités Xiaomi, mises à jour HyperOS, tests et fuites.',
  'Huawei Central': 'Actualités Huawei, appareils, mises à jour HarmonyOS et tests.',
  'Android Update Tracker': 'Versions Android disponibles par téléphone et dates de mise à jour.',
  'سعودي اندرويد': 'Actualités arabes sur Android, les téléphones, les applications et les systèmes.',
  'The Verge': 'Actualités technologiques, produits et culture numérique.',
  TechCrunch: 'Actualités des entreprises technologiques, start-up et innovation.',
  Engadget: 'Actualités des appareils, de l’électronique grand public et de la technologie.',
  WIRED: 'Technologie, sciences et leur impact sur la société.',
  COMSS: 'Logiciels de sécurité, cybersécurité, mises à jour Windows et Android.',
  Tunecom: 'Guides et actualités Windows, logiciels, sécurité numérique et matériel.',
  'أكوا ويب': 'Site technologique arabe couvrant l’IA, la programmation, les applications et les jeux.',
  'البوابة التقنية': 'Actualités technologiques, entreprises et produits en arabe.',
  'مجلة عالم التكنولوجيا': 'Magazine arabe couvrant la technologie, les appareils et les applications.',
  MacRumors: 'Actualités Apple, fuites de produits et mises à jour des systèmes.',
  '9to5Mac': 'Actualités Apple, Mac, iPhone, logiciels et services.',
  Reuters: 'Couverture internationale des entreprises, de l’économie et de la technologie.',
  Bloomberg: 'Actualités des affaires, des marchés, des entreprises et de la technologie.',
  'Associated Press': 'Couverture internationale et rapports technologiques.',
  TechPowerUp: 'Actualités et tests des cartes graphiques et du matériel informatique.',
  "Tom's Hardware": 'Actualités et tests des ordinateurs, processeurs et composants.',
  VideoCardz: 'Actualités des cartes graphiques, GPU et technologies d’affichage.',
  Wccftech: 'Actualités et tests du matériel, des processeurs, du graphisme et des jeux.',
  HotHardware: 'Actualités et tests des ordinateurs et technologies de calcul.',
}

const ru: DescriptionTable = {
  GSMArena: 'Характеристики, обзоры и новости мобильных телефонов.',
  'Android Authority': 'Новости Android, телефонов, приложений и умных устройств.',
  '9to5Google': 'Новости Google, Android и связанных продуктов и сервисов.',
  SamMobile: 'Новости устройств Samsung, их ПО и обновлений.',
  Frandroid: 'Французские технологические новости, обзоры телефонов и гид покупок.',
  XimiTime: 'Новости Xiaomi, обновления HyperOS, обзоры и утечки.',
  'Huawei Central': 'Новости Huawei, устройства, обновления HarmonyOS и обзоры.',
  'Android Update Tracker': 'Доступные версии Android для телефонов и даты обновлений.',
  'سعودي اندرويد': 'Арабские новости об Android, телефонах, приложениях и системах.',
  'The Verge': 'Новости технологий, продуктов и цифровой культуры.',
  TechCrunch: 'Новости технологических компаний, стартапов и инноваций.',
  Engadget: 'Новости устройств, бытовой электроники и технологий.',
  WIRED: 'Технологии, наука и их влияние на общество.',
  COMSS: 'Защитное ПО, информационная безопасность, обновления Windows и Android.',
  Tunecom: 'Руководства и новости Windows, программы, цифровая безопасность и железо.',
  'أكوا ويب': 'Арабский технологический сайт об ИИ, программировании, приложениях и играх.',
  'البوابة التقنية': 'Арабские новости технологий, компаний и продуктов.',
  'مجلة عالم التكنولوجيا': 'Арабский журнал о технологиях, устройствах и приложениях.',
  MacRumors: 'Новости Apple, утечки продуктов и обновления систем.',
  '9to5Mac': 'Новости Apple, Mac и iPhone, ПО и сервисы.',
  Reuters: 'Международные новости компаний, экономики и технологий.',
  Bloomberg: 'Новости бизнеса, рынков, компаний и технологий.',
  'Associated Press': 'Международные новости и технологические репортажи.',
  TechPowerUp: 'Новости и обзоры видеокарт и компьютерного железа.',
  "Tom's Hardware": 'Новости и обзоры компьютеров, процессоров и комплектующих.',
  VideoCardz: 'Новости видеокарт, GPU и технологий отображения.',
  Wccftech: 'Новости и обзоры железа, процессоров, графики и игр.',
  HotHardware: 'Новости и обзоры компьютеров и вычислительных технологий.',
}

const TABLES: Record<SourceDescriptionLanguage, DescriptionTable> = { en, fr, ru }

export function translateSourceDescription(
  name: string,
  language: SourceDescriptionLanguage,
  fallback: string,
): string {
  return TABLES[language][name] ?? fallback
}
