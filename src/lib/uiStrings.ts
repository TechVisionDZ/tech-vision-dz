// Interface strings for components that are rendered in the language of the
// content on screen (article pages carry a `?lang=` / route language). The rest
// of the site chrome stays in Algerian Darija, so this module only covers the
// strings the newer engagement surfaces need. Adding another language means
// adding one entry to UI_STRINGS — component code never hardcodes a label.

import { DEFAULT_LANGUAGE, isSupportedLanguage, type LanguageCode } from './locale'
import type { SocialPlatform } from './supabase/types'

export interface UiStrings {
  followCta: string
  followTitle: string
  followIntro: string
  close: string
  shareHeading: string
  copyLink: string
  copySuccess: string
  copyError: string
  shareEmail: string
  shareNative: string
  viewImage: string
  closeImage: string
  imageViewerLabel: string
  platforms: Record<SocialPlatform, string>
}

const AR_PLATFORMS: Record<SocialPlatform, string> = {
  facebook: 'فيسبوك',
  instagram: 'إنستغرام',
  tiktok: 'تيك توك',
  youtube: 'يوتيوب',
  telegram: 'تيليغرام',
  threads: 'ثريدز',
  x: 'إكس (X)',
  whatsapp: 'واتساب',
  discord: 'ديسكورد',
  github: 'غيت هاب',
  linkedin: 'لينكد إن',
  viber: 'فايبر',
  '1tik': '1Tik',
  wesh: 'WESH',
  snapchat: 'سناب شات',
  reddit: 'ريديت',
  vk: 'في كي (VK)',
  okru: 'أودنوكلاسنيكي (OK.ru)',
  weibo: 'ويبو (Weibo)',
  rednote: 'ريد نوت (RedNote)',
  imo: 'آيمو (imo)',
  bluesky: 'بلوسكاي (Bluesky)',
  linktree: 'لينكتري (Linktree)',
}

const LATIN_PLATFORMS: Record<SocialPlatform, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  telegram: 'Telegram',
  threads: 'Threads',
  x: 'X',
  whatsapp: 'WhatsApp',
  discord: 'Discord',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  viber: 'Viber',
  '1tik': '1Tik',
  wesh: 'WESH',
  snapchat: 'Snapchat',
  reddit: 'Reddit',
  vk: 'VK',
  okru: 'OK.ru',
  weibo: 'Weibo',
  rednote: 'RedNote',
  imo: 'imo',
  bluesky: 'Bluesky',
  linktree: 'Linktree',
}

const RU_PLATFORMS: Record<SocialPlatform, string> = {
  ...LATIN_PLATFORMS,
  facebook: 'Фейсбук',
  instagram: 'Инстаграм',
  youtube: 'Ютуб',
  telegram: 'Телеграм',
  threads: 'Threads',
  whatsapp: 'Ватсап',
  discord: 'Дискорд',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  viber: 'Viber',
  snapchat: 'Snapchat',
  reddit: 'Реддит',
  vk: 'ВКонтакте',
  okru: 'Одноклассники',
  weibo: 'Вейбо',
  rednote: 'Ред нот',
  bluesky: 'Bluesky',
  linktree: 'Linktree',
}

const UI_STRINGS: Record<LanguageCode, UiStrings> = {
  arq: {
    followCta: 'تابع Tech Vision DZ',
    followTitle: 'تابع Tech Vision DZ',
    followIntro: 'اختار المنصة اللي تحب تتابعنا فيها.',
    close: 'إغلاق',
    shareHeading: 'شارك المقال',
    copyLink: 'نسخ الرابط',
    copySuccess: 'تم نسخ الرابط',
    copyError: 'ما قدرناش ننسخو الرابط. انسخو بيدك.',
    shareEmail: 'البريد الإلكتروني',
    shareNative: 'مشاركة',
    viewImage: 'تكبير الصورة',
    closeImage: 'إغلاق الصورة',
    imageViewerLabel: 'عرض الصورة',
    platforms: AR_PLATFORMS,
  },
  ar: {
    followCta: 'تابع Tech Vision DZ',
    followTitle: 'تابع Tech Vision DZ',
    followIntro: 'اختر المنصة التي تحب متابعتنا عليها.',
    close: 'إغلاق',
    shareHeading: 'شارك المقال',
    copyLink: 'نسخ الرابط',
    copySuccess: 'تم نسخ الرابط',
    copyError: 'تعذّر نسخ الرابط. انسخه يدوياً.',
    shareEmail: 'البريد الإلكتروني',
    shareNative: 'مشاركة',
    viewImage: 'تكبير الصورة',
    closeImage: 'إغلاق الصورة',
    imageViewerLabel: 'عرض الصورة',
    platforms: AR_PLATFORMS,
  },
  en: {
    followCta: 'Follow Tech Vision DZ',
    followTitle: 'Follow Tech Vision DZ',
    followIntro: 'Pick the platform where you want to follow us.',
    close: 'Close',
    shareHeading: 'Share this article',
    copyLink: 'Copy link',
    copySuccess: 'Link copied',
    copyError: 'Could not copy the link. Please copy it manually.',
    shareEmail: 'Email',
    shareNative: 'Share',
    viewImage: 'Enlarge image',
    closeImage: 'Close image',
    imageViewerLabel: 'Image preview',
    platforms: LATIN_PLATFORMS,
  },
  fr: {
    followCta: 'Suivez Tech Vision DZ',
    followTitle: 'Suivez Tech Vision DZ',
    followIntro: 'Choisissez la plateforme sur laquelle vous voulez nous suivre.',
    close: 'Fermer',
    shareHeading: 'Partager cet article',
    copyLink: 'Copier le lien',
    copySuccess: 'Lien copié',
    copyError: 'Impossible de copier le lien. Copiez-le manuellement.',
    shareEmail: 'E-mail',
    shareNative: 'Partager',
    viewImage: 'Agrandir l’image',
    closeImage: 'Fermer l’image',
    imageViewerLabel: 'Aperçu de l’image',
    platforms: LATIN_PLATFORMS,
  },
  ru: {
    followCta: 'Подписывайтесь на Tech Vision DZ',
    followTitle: 'Подписывайтесь на Tech Vision DZ',
    followIntro: 'Выберите платформу, где вам удобно следить за нами.',
    close: 'Закрыть',
    shareHeading: 'Поделиться статьёй',
    copyLink: 'Скопировать ссылку',
    copySuccess: 'Ссылка скопирована',
    copyError: 'Не удалось скопировать ссылку. Скопируйте её вручную.',
    shareEmail: 'Эл. почта',
    shareNative: 'Поделиться',
    viewImage: 'Увеличить изображение',
    closeImage: 'Закрыть изображение',
    imageViewerLabel: 'Просмотр изображения',
    platforms: RU_PLATFORMS,
  },
}

export function getUiStrings(language: LanguageCode): UiStrings {
  return UI_STRINGS[language] ?? UI_STRINGS[DEFAULT_LANGUAGE]
}

// Non-article surfaces (header, footer) have no content language of their own.
// They follow the document language the article page sets, falling back to the
// site default when it is not one of the supported codes.
export function uiLanguageFromDocument(): LanguageCode {
  if (typeof document === 'undefined') {
    return DEFAULT_LANGUAGE
  }
  const lang = document.documentElement.lang
  if (!lang) {
    return DEFAULT_LANGUAGE
  }
  const normalized = lang.toLowerCase()
  if (normalized === 'ar-dz') {
    return DEFAULT_LANGUAGE
  }
  const base = normalized.split('-')[0]
  return isSupportedLanguage(base) ? base : DEFAULT_LANGUAGE
}
