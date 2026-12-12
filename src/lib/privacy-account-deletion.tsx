// Account-deletion disclosure for the website privacy policy.
//
// The behaviour documented here comes from migration 0081 and the account page:
// a signed-in user requests deletion from /account, the account is scheduled
// 15 days ahead, the request is cancelled by a new sign-in or by the cancel
// button, and an hourly pg_cron job then removes the avatar objects, deletes the
// auth user (cascading to the profile, saved articles, comments and likes) and
// keeps only a keyed hash of the email in a denylist.

import type { LegalSection } from '../components/LegalPage'
import type { LegalLanguage } from './legal'

export const PRIVACY_LAST_UPDATED = {
  iso: '2026-12-12',
  ar: '12 ديسمبر 2026',
  en: '12 December 2026',
  fr: '12 décembre 2026',
  ru: '12 декабря 2026',
} as const

const ACCOUNT_DELETION: Record<LegalLanguage, LegalSection> = {
  ar: {
    id: 'account-deletion',
    title: 'حذف الحساب',
    content: (
      <>
        <p>
          يمكنك طلب حذف حسابك مباشرة من صفحة حسابك، دون مراسلة الدعم. لا يمكن
          حذف حسابات المسؤولين من الواجهة.
        </p>
        <p>عند إرسال الطلب:</p>
        <ul>
          <li>
            يُجدول الحساب للحذف النهائي بعد <strong>15 يومًا</strong> من تاريخ
            الطلب، ويظهر التاريخ في صفحة حسابك.
          </li>
          <li>تبقى بياناتك محفوظة خلال هذه الفترة ويظهر الحساب بحالة «قيد الحذف».</li>
          <li>
            يُلغى الطلب تلقائيًا إذا سجّلت الدخول خلال فترة السماح، ويعود حسابك
            إلى وضعه الطبيعي.
          </li>
          <li>يمكنك أيضًا إلغاء الطلب يدويًا من صفحة حسابك في أي وقت خلال الفترة.</li>
        </ul>
        <p>
          بعد انتهاء المدة دون تسجيل دخول، تُعالَج عملية الحذف تلقائيًا كل ساعة:
          تُحذف صورة ملفك الشخصي، ثم يُحذف حساب الدخول نهائيًا. ومع حذف الحساب
          تُزال بيانات الملف والمقالات المحفوظة والتعليقات والإعجابات. تبقى
          رسائل الدردشة التي أرسلتها دون اسم مرسل. لا تُحفظ نسخة من بياناتك بعد
          الحذف النهائي.
        </p>
        <p>
          لا يمكن استخدام البريد الإلكتروني نفسه لإنشاء حساب جديد بعد الحذف
          النهائي. يُحفظ لهذا الغرض بصمة مشفّرة للبريد فقط، ولا يُحفظ البريد
          نفسه في قائمة الحذف.
        </p>
      </>
    ),
  },
  en: {
    id: 'account-deletion',
    title: 'Account Deletion',
    content: (
      <>
        <p>
          You can request deletion of your account directly from your account page,
          without contacting support. Administrator accounts cannot be deleted
          from the interface.
        </p>
        <p>When you send the request:</p>
        <ul>
          <li>
            The account is scheduled for permanent deletion <strong>15 days</strong>{' '}
            after the request date, and your account page shows that date.
          </li>
          <li>
            Your data stays stored during that period and the account shows as
            pending deletion.
          </li>
          <li>
            The request is cancelled automatically if you sign in during the grace
            period, and the account returns to its normal state.
          </li>
          <li>
            You can also cancel the request yourself from your account page at any
            time during the period.
          </li>
        </ul>
        <p>
          If the period ends without a sign-in, deletion runs automatically every
          hour: your profile picture is removed, then the sign-in account is
          deleted permanently. Deleting the account removes the profile data,
          saved articles, comments and likes. Chat messages you sent stay without
          a sender name. No copy of your data is kept after permanent deletion.
        </p>
        <p>
          The same email address cannot be used to create a new account after
          permanent deletion. Only an encrypted fingerprint of the address is
          stored for that purpose; the address itself is not kept in the deletion
          list.
        </p>
      </>
    ),
  },
  fr: {
    id: 'account-deletion',
    title: 'Suppression du compte',
    content: (
      <>
        <p>
          Vous pouvez demander la suppression de votre compte directement depuis
          votre page de compte, sans contacter l’assistance. Les comptes
          administrateurs ne peuvent pas être supprimés depuis l’interface.
        </p>
        <p>Lorsque vous envoyez la demande :</p>
        <ul>
          <li>
            Le compte est programmé pour une suppression définitive{' '}
            <strong>15 jours</strong> après la date de la demande, et votre page
            de compte affiche cette date.
          </li>
          <li>
            Vos données restent stockées pendant cette période et le compte
            apparaît comme en attente de suppression.
          </li>
          <li>
            La demande est annulée automatiquement si vous vous connectez pendant
            le délai de grâce, et le compte retrouve son état normal.
          </li>
          <li>
            Vous pouvez aussi annuler la demande vous-même depuis votre page de
            compte à tout moment pendant cette période.
          </li>
        </ul>
        <p>
          Si la période se termine sans connexion, la suppression s’exécute
          automatiquement toutes les heures : votre photo de profil est supprimée,
          puis le compte de connexion est effacé définitivement. La suppression du
          compte retire les données du profil, les articles enregistrés, les
          commentaires et les mentions J’aime. Les messages de chat que vous avez
          envoyés restent sans nom d’expéditeur. Aucune copie de vos données n’est
          conservée après la suppression définitive.
        </p>
        <p>
          La même adresse e-mail ne peut plus servir à créer un nouveau compte
          après la suppression définitive. Seule une empreinte chiffrée de
          l’adresse est conservée à cette fin ; l’adresse elle-même n’est pas
          gardée dans la liste de suppression.
        </p>
      </>
    ),
  },
  ru: {
    id: 'account-deletion',
    title: 'Удаление аккаунта',
    content: (
      <>
        <p>
          Вы можете запросить удаление аккаунта прямо на странице аккаунта, не
          обращаясь в поддержку. Аккаунты администраторов нельзя удалить через
          интерфейс.
        </p>
        <p>После отправки запроса:</p>
        <ul>
          <li>
            Аккаунт планируется к окончательному удалению через{' '}
            <strong>15 дней</strong> после даты запроса, и эта дата видна на
            странице аккаунта.
          </li>
          <li>
            В этот период данные остаются сохранёнными, а аккаунт отмечен как
            ожидающий удаления.
          </li>
          <li>
            Запрос отменяется автоматически, если вы войдёте в аккаунт в течение
            льготного периода, и аккаунт вернётся в обычное состояние.
          </li>
          <li>
            Вы также можете отменить запрос сами на странице аккаунта в любое
            время в этот период.
          </li>
        </ul>
        <p>
          Если период закончится без входа, удаление выполняется автоматически
          каждый час: сначала удаляется фото профиля, затем аккаунт входа
          удаляется окончательно. Вместе с аккаунтом удаляются данные профиля,
          сохранённые статьи, комментарии и отметки «нравится». Отправленные вами
          сообщения чата остаются без имени отправителя. Копия ваших данных после
          окончательного удаления не сохраняется.
        </p>
        <p>
          Тот же адрес электронной почты нельзя использовать для нового аккаунта
          после окончательного удаления. Для этого хранится только зашифрованный
          отпечаток адреса; сам адрес в списке удаления не сохраняется.
        </p>
      </>
    ),
  },
}

// Places the deletion section before the contact section, replacing it when a
// document already contains one.
export function withAccountDeletion(
  sections: LegalSection[],
  language: LegalLanguage,
): LegalSection[] {
  const deletion = ACCOUNT_DELETION[language]
  const withoutOld = sections.filter((section) => section.id !== deletion.id)
  const contactIndex = withoutOld.findIndex((section) => section.id === 'contact')
  if (contactIndex === -1) {
    return [...withoutOld, deletion]
  }
  return [
    ...withoutOld.slice(0, contactIndex),
    deletion,
    ...withoutOld.slice(contactIndex),
  ]
}
