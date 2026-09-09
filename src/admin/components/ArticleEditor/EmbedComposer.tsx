import { useState } from 'react'
import { EmbedBlock } from '../../../components/EmbedBlock'
import {
  addEmbedLineToBody,
  listEmbedLines,
  removeEmbedLineFromBody,
  replaceEmbedLineInBody,
} from '../../../lib/embeds/body'
import { parseEmbedUrl, serializeEmbedLine } from '../../../lib/embeds/parse'
import { embedPlatformLabel } from '../../../lib/embeds/render'

interface EmbedComposerProps {
  body: string
  onBodyChange: (body: string) => void
}

const PLATFORM_OPTIONS: { value: string; label: string }[] = [
  { value: 'auto', label: 'اكتشاف تلقائي' },
  { value: 'youtube', label: 'يوتيوب' },
  { value: 'facebook', label: 'فيسبوك' },
  { value: 'x', label: 'إكس (تويتر)' },
  { value: 'instagram', label: 'إنستغرام' },
  { value: 'tiktok', label: 'تيك توك' },
]

const INVALID_MESSAGE =
  'رابط مضمّن غير صالح. أدخل رابط https:// صالحاً من يوتيوب أو فيسبوك أو إكس أو إنستغرام أو تيك توك.'

export function EmbedComposer({ body, onBodyChange }: EmbedComposerProps) {
  const [url, setUrl] = useState('')
  const [platformChoice, setPlatformChoice] = useState('auto')
  const [editingLine, setEditingLine] = useState<string | null>(null)

  const parsed = parseEmbedUrl(url)
  const platformMatch =
    parsed !== null && (platformChoice === 'auto' || parsed.platform === platformChoice)
  const valid = platformMatch
  const hasText = url.trim().length > 0
  const invalid = hasText && parsed === null
  const mismatch = hasText && parsed !== null && !platformMatch

  const embeds = listEmbedLines(body)

  const handleSubmit = () => {
    if (!parsed) {
      return
    }
    const markerLine = serializeEmbedLine(parsed)
    const nextBody = editingLine
      ? replaceEmbedLineInBody(body, editingLine, markerLine)
      : addEmbedLineToBody(body, markerLine)
    onBodyChange(nextBody)
    setUrl('')
    setEditingLine(null)
  }

  const handleEdit = (markerLine: string, originalUrl: string) => {
    setEditingLine(markerLine)
    setUrl(originalUrl)
    setPlatformChoice('auto')
  }

  const handleRemove = (markerLine: string) => {
    onBodyChange(removeEmbedLineFromBody(body, markerLine))
  }

  return (
    <div className="admin-embed">
      {embeds.length > 0 ? (
        <ul className="admin-embed__list">
          {embeds.map((item) => (
            <li key={item.line} className="admin-embed__item">
              <span className="admin-embed__item-info">
                <span className="admin-embed__platform">
                  {embedPlatformLabel(item.embed.platform)}
                </span>
                <span className="admin-embed__url" dir="ltr">
                  {item.embed.url}
                </span>
              </span>
              <span className="admin-embed__actions">
                <button
                  type="button"
                  className="admin-btn admin-btn--secondary admin-btn--sm"
                  onClick={() => handleEdit(item.line, item.embed.url)}
                >
                  تعديل
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn--danger admin-btn--sm"
                  onClick={() => handleRemove(item.line)}
                >
                  حذف
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-embed__empty">
          لا يوجد محتوى مضمّن في هذا المحتوى بعد.
        </p>
      )}

      <div className="admin-embed__composer">
        <label className="admin-field">
          <span className="admin-field__label">المنصة</span>
          <select
            className="admin-field__control"
            value={platformChoice}
            onChange={(e) => setPlatformChoice(e.target.value)}
          >
            {PLATFORM_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="admin-field">
          <span className="admin-field__label">رابط المضمّن</span>
          <input
            className="admin-field__control"
            dir="ltr"
            type="url"
            placeholder="https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <span className="admin-field__hint">
            الصق رابط المنشور أو الفيديو وسيتم اكتشاف المنصة تلقائياً.
          </span>
        </label>

        <div aria-live="polite">
          {invalid && (
            <p className="admin-embed__status admin-embed__status--error" role="alert">
              <span aria-hidden="true">✕</span> {INVALID_MESSAGE}
            </p>
          )}
          {mismatch && (
            <p className="admin-embed__status admin-embed__status--error" role="alert">
              <span aria-hidden="true">✕</span> المنصة المختارة لا تطابق الرابط المُدخل.
            </p>
          )}
          {valid && parsed && (
            <p className="admin-embed__status admin-embed__status--ok">
              <span aria-hidden="true">✓</span> رابط مضمّن صالح — المنصة:{' '}
              {embedPlatformLabel(parsed.platform)}.
            </p>
          )}
        </div>

        {valid && parsed && (
          <div className="admin-embed__preview">
            <EmbedBlock embed={parsed} />
          </div>
        )}

        <div className="admin-embed__actions">
          <button
            type="button"
            className="admin-btn admin-btn--primary admin-btn--sm"
            disabled={!valid}
            onClick={handleSubmit}
          >
            {editingLine ? 'حفظ التعديل' : 'إضافة المضمّن'}
          </button>
          {editingLine && (
            <button
              type="button"
              className="admin-btn admin-btn--secondary admin-btn--sm"
              onClick={() => {
                setEditingLine(null)
                setUrl('')
              }}
            >
              إلغاء
            </button>
          )}
        </div>
      </div>
    </div>
  )
}