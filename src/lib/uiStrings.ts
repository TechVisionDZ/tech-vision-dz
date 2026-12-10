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
export interface CommentUiStrings {
  title: string
  count: string
  empty: string
  loading: string
  loadError: string
  writePlaceholder: string
  submit: string
  submitting: string
  pendingNotice: string
  signInToComment: string
  signIn: string
  reply: string
  like: string
  liked: string
  report: string
  reportPrompt: string
  reportSent: string
  reportDuplicate: string
  reportError: string
  edit: string
  save: string
  cancel: string
  delete: string
  deleteConfirm: string
  edited: string
  ownerOnly: string
  invalid: string
  authRequired: string
  statusPending: string
  statusRejected: string
  statusHidden: string
  statusDeleted: string
}

const COMMENT_UI_STRINGS: Record<LanguageCode, CommentUiStrings> = {
  arq: {
    title:
 'التعاليق',
    count: 'تعليق',
    empty: 'ما كاين حتى تعليق معتمد. كون الأول.',
    loading: 'راهي تتحمّل التعاليق...',
    loadError: 'ما قدرناش نحمّلو التعاليق.',
    writePlaceholder: 'كتب تعليقك هنا...',
    submit: 'أرسل التعليق',
    submitting: 'راهي تتبعث...',
    pendingNotice: 'تم استلام تعليقك وهو قيد المراجعة قبل النشر.',
    signInToComment: 'سجّل الدخول باش تقدر تعلق، ترد، تعجب أو تبلغ.',
    signIn: 'سجّل الدخول',
    reply: 'رد',
    like: 'أعجبني',
    liked: 'أعجبتني',
    report: 'بلّغ',
    reportPrompt: 'علاش راك تبلغ على هذا التعليق؟',
    reportSent: 'توصل البلاغ. شكراً.',
    reportDuplicate: 'سبق وبلغت على هذا التعليق.',
    reportError: 'ما قدرناش نبعثو البلاغ.',
    edit: 'عدّل',
    save: 'احفظ',
    cancel: 'إلغاء',
    delete: 'احذف',
    deleteConfirm: 'متأكد تحب تحذف تعليقك؟',
    edited: 'معدّل',
    ownerOnly: 'تقدر تعدّل/تحذف غير تعاليقك.',
    invalid: 'التعليق لازم يكون بين 2 و2000 حرف.',
    authRequired: 'لازم تسجيل الدخول.',
    statusPending: 'قيد المراجعة',
    statusRejected: 'مرفوض',
    statusHidden: 'مخفي',
    statusDeleted: 'محذوف',
  },
  ar: {
    title: 'التعليقات',
    count: 'تعليق',
    empty: 'لا توجد تعليقات معتمدة بعد. كن الأول.',
    loading: 'جارٍ تحميل التعليقات...',
    loadError: 'تعذر تحميل التعليقات.',
    writePlaceholder: 'اكتب تعليقك هنا...',
    submit: 'إرسال التعليق',
    submitting: 'جارٍ الإرسال...',
    pendingNotice: 'تم استلام تعليقك وهو بانتظار المراجعة قبل النشر.',
    signInToComment: 'سجّل الدخول للتعليق والرد والإعجاب والإبلاغ.',
    signIn: 'تسجيل الدخول',
    reply: 'رد',
    like: 'إعجاب',
    liked: 'أعجبتني',
    report: 'إبلاغ',
    reportPrompt: 'لماذا تبلغ عن هذا التعليق؟',
    reportSent: 'تم استلام البلاغ. شكراً لك.',
    reportDuplicate: 'لقد أبلغت عن هذا التعليق مسبقاً.',
    reportError: 'تعذر إرسال البلاغ.',
    edit: 'تعديل',
    save: 'حفظ',
    cancel: 'إلغاء',
    delete: 'حذف',
    deleteConfirm: 'هل أنت متأكد من حذف تعليقك؟',
    edited: 'معدّل',
    ownerOnly: 'يمكنك تعديل/حذف تعليقاتك فقط.',
    invalid: 'يجب أن يكون التعليق بين 2 و2000 حرف.',
    authRequired: 'يلزم تسجيل الدخول.',
    statusPending: 'قيد المراجعة',
    statusRejected: 'مرفوض',
    statusHidden: 'مخفي',
    statusDeleted: 'محذوف',
  },
  en: {
    title: 'Comments',
    count: 'comments',
    empty: 'No approved comments yet. Be the first.',
    loading: 'Loading comments...',
    loadError: 'Could not load comments.',
    writePlaceholder: 'Write your comment...',
    submit: 'Post comment',
    submitting: 'Posting...',
    pendingNotice: 'Your comment was received and is pending moderation before publishing.',
    signInToComment: 'Sign in to comment, reply, like, or report.',
    signIn: 'Sign in',
    reply: 'Reply',
    like: 'Like',
    liked: 'Liked',
    report: 'Report',
    reportPrompt: 'Why are you reporting this comment?',
    reportSent: 'Report received. Thank you.',
    reportDuplicate: 'You have already reported this comment.',
    reportError: 'Could not send the report.',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    deleteConfirm: 'Are you sure you want to delete your comment?',
    edited: 'edited',
    ownerOnly: 'You can only edit/delete your own comments.',
    invalid: 'Comment must be between 2 and 2000 characters.',
    authRequired: 'Sign in required.',
    statusPending: 'Pending review',
    statusRejected: 'Rejected',
    statusHidden: 'Hidden',
    statusDeleted: 'Deleted',
  },
  fr: {
    title: 'Commentaires',
    count: 'commentaires',
    empty: "Aucun commentaire approuvé pour l'instant. Soyez le premier.",
    loading: 'Chargement des commentaires...',
    loadError: 'Impossible de charger les commentaires.',
    writePlaceholder: 'Écrivez votre commentaire...',
    submit: 'Publier le commentaire',
    submitting: 'Envoi...',
    pendingNotice: 'Votre commentaire a été reçu et est en attente de modération avant publication.',
    signInToComment: 'Connectez-vous pour commenter, répondre, aimer ou signaler.',
    signIn: 'Se connecter',
    reply: 'Répondre',
    like: "J'aime",
    liked: 'Aimé',
    report: 'Signaler',
    reportPrompt: 'Pourquoi signalez-vous ce commentaire ?',
    reportSent: 'Signalement reçu. Merci.',
    reportDuplicate: 'Vous avez déjà signalé ce commentaire.',
    reportError: "Impossible d'envoyer le signalement.",
    edit: 'Modifier',
    save: 'Enregistrer',
    cancel: 'Annuler',
    delete: 'Supprimer',
    deleteConfirm: 'Voulez-vous vraiment supprimer votre commentaire ?',
    edited: 'modifié',
    ownerOnly: 'Vous ne pouvez modifier/supprimer que vos propres commentaires.',
    invalid: 'Le commentaire doit contenir entre 2 et 2000 caractères.',
    authRequired: 'Connexion requise.',
    statusPending: 'En attente de modération',
    statusRejected: 'Rejeté',
    statusHidden: 'Masqué',
    statusDeleted: 'Supprimé',
  },
  ru: {
    title: 'Комментарии',
    count: 'комментариев',
    empty: 'Пока нет одобренных комментариев. Будьте первым.',
    loading: 'Загрузка комментариев...',
    loadError: 'Не удалось загрузить комментарии.',
    writePlaceholder: 'Напишите комментарий...',
    submit: 'Отправить комментарий',
    submitting: 'Отправка...',
    pendingNotice: 'Ваш комментарий получен и ожидает модерации перед публикацией.',
    signInToComment: 'Войдите, чтобы комментировать, отвечать, ставить лайки или жаловаться.',
    signIn: 'Войти',
    reply: 'Ответить',
    like: 'Нравится',
    liked: 'Понравилось',
    report: 'Пожаловаться',
    reportPrompt: 'Почему вы жалуетесь на этот комментарий?',
    reportSent: 'Жалоба получена. Спасибо.',
    reportDuplicate: 'Вы уже пожаловались на этот комментарий.',
    reportError: 'Не удалось отправить жалобу.',
    edit: 'Изменить',
    save: 'Сохранить',
    cancel: 'Отмена',
    delete: 'Удалить',
    deleteConfirm: 'Вы уверены, что хотите удалить свой комментарий?',
    edited: 'изменено',
    ownerOnly: 'Вы можете изменять/удалять только свои комментарии.',
    invalid: 'Комментарий должен содержать от 2 до 2000 символов.',
    authRequired: 'Требуется вход.',
    statusPending: 'На модерации',
    statusRejected: 'Отклонён',
    statusHidden: 'Скрыт',
    statusDeleted: 'Удалён',
  },
}

export function getCommentUiStrings(language: LanguageCode): CommentUiStrings {
  return COMMENT_UI_STRINGS[language] ?? COMMENT_UI_STRINGS[DEFAULT_LANGUAGE]
}
