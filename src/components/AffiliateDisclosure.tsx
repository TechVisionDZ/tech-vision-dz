const AFFILIATE_DISCLOSURE_TEXT =
  '📌 تنبيه: بعض الروابط في هذا المقال قد تكون روابط إحالة (Affiliate Links). في حال التسجيل أو الشراء عن طريقها، قد نحصل على عمولة بدون أي تكلفة إضافية عليك.'

export function AffiliateDisclosure() {
  return (
    <aside className="affiliate-disclosure" role="note">
      <p>{AFFILIATE_DISCLOSURE_TEXT}</p>
    </aside>
  )
}