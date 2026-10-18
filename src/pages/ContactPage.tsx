import { useState } from 'react'
import { StaticPage } from '../components/StaticPage'
import { useSite } from '../lib/site'
import { usePageMeta } from '../lib/usePageMeta'
import {
  isValidEmail,
  submitContactMessage,
  contactCooldownRemaining,
  markContactAttempt,
  isValidContactName,
  isValidSubject,
  isValidMessage,
} from '../lib/supabase/queries'

function paragraphs(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

type FormMessage = { type: 'success' | 'error' | 'info'; text: string } | null

export function ContactPage() {
  usePageMeta({
    title: 'اتصل بنا',
    description: 'تواصل مع فريق TECH VISION DZ لأي استفسار أو ملاحظة.',
    canonicalPath: '/contact',
  })

  const { settings } = useSite()
  const contactLines = settings.contact_content
    ? paragraphs(settings.contact_content)
    : []

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessageText] = useState('')
  const [busy, setBusy] = useState(false)
  const [formMessage, setFormMessage] = useState<FormMessage>(null)

  const handleSubmit = async () => {
    if (busy) {
      return
    }
    const cleanName = name.trim()
    const cleanEmail = email.trim()
    const cleanSubject = subject.trim()
    const cleanMessage = message.trim()

    if (!isValidContactName(cleanName)) {
      setFormMessage({ type: 'error', text: 'يرجى إدخال الاسم (من 1 إلى 120 حرفاً).' })
      return
    }
    if (!isValidEmail(cleanEmail)) {
      setFormMessage({ type: 'error', text: 'يرجى إدخال بريد إلكتروني صحيح.' })
      return
    }
    if (!isValidSubject(cleanSubject)) {
      setFormMessage({ type: 'error', text: 'يرجى إدخال موضوع الرسالة (من 1 إلى 200 حرف).' })
      return
    }
    if (!isValidMessage(cleanMessage)) {
      setFormMessage({ type: 'error', text: 'يرجى إدخال نص الرسالة (من 1 إلى 4000 حرف).' })
      return
    }

    const waitMs = contactCooldownRemaining(cleanEmail)
    if (waitMs > 0) {
      setFormMessage({
        type: 'info',
        text: 'لقد أرسلت رسالة من هذا البريد مؤخراً. يرجى المحاولة بعد قليل.',
      })
      return
    }

    setBusy(true)
    setFormMessage(null)
    try {
      markContactAttempt(cleanEmail)
      await submitContactMessage({
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
      })
      setFormMessage({
        type: 'success',
        text: 'شكراً لتواصلك معنا! سنعاود الاتصال بك في أقرب وقت.',
      })
      setName('')
      setEmail('')
      setSubject('')
      setMessageText('')
    } catch {
      setFormMessage({
        type: 'error',
        text: 'تعذر إرسال الرسالة حالياً. يرجى المحاولة لاحقاً.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <StaticPage title="اتصل بنا">
      {contactLines.length > 0 ? (
        contactLines.map((line, index) => <p key={index}>{line}</p>)
      ) : (
        <>
          <p>
            يسعدنا التواصل معك. يمكنك مراسلتنا على البريد الإلكتروني التالي
            لأي استفسار أو ملاحظات:
          </p>
          <p>
            <a href="mailto:contact@techvisiondz.com">contact@techvisiondz.com</a>
          </p>
          <p>
            نرحب أيضاً بمساهماتكم ومقترحاتكم حول المواضيع التي ترغبون في
            قراءتها.
          </p>
        </>
      )}

      <form
        className="contact-form"
        onSubmit={(e) => {
          e.preventDefault()
          void handleSubmit()
        }}
      >
        <h2 className="contact-form__title">إرسال رسالة</h2>

        {formMessage && (
          <p
            className={`contact-form__message contact-form__message--${formMessage.type}`}
            role={formMessage.type === 'error' ? 'alert' : 'status'}
          >
            {formMessage.text}
          </p>
        )}

        <div className="contact-form__row">
          <div className="contact-form__field">
            <label className="contact-form__label" htmlFor="contact-name">
              الاسم
            </label>
            <input
              id="contact-name"
              name="name"
              className="contact-form__input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
          </div>
          <div className="contact-form__field">
            <label className="contact-form__label" htmlFor="contact-email">
              البريد الإلكتروني
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              className="contact-form__input"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="contact-form__field">
          <label className="contact-form__label" htmlFor="contact-subject">
            الموضوع
          </label>
          <input
            id="contact-subject"
            name="subject"
            className="contact-form__input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </div>

        <div className="contact-form__field">
          <label className="contact-form__label" htmlFor="contact-message">
            الرسالة
          </label>
          <textarea
            id="contact-message"
            name="message"
            className="contact-form__input contact-form__textarea"
            rows={5}
            value={message}
            onChange={(e) => setMessageText(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="contact-form__submit"
          disabled={busy}
        >
          {busy ? 'جاري الإرسال...' : 'إرسال الرسالة'}
        </button>
      </form>
    </StaticPage>
  )
}