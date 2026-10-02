import { useRef, useState } from 'react'
import {
  deleteAdminMedia,
  getAdminMedia,
  uploadAdminMedia,
  writeAdminAuditLog,
  type AdminMedia,
} from '../lib/adminQueries'
import { useAsyncData } from '../lib/useAsyncData'
import { useAuth } from '../lib/auth'
import {
  AdminLoading,
  AdminError,
  AdminEmpty,
  AdminPageHeader,
} from '../components/AdminState'
import { formatDateTime, formatBytes } from '../lib/format'
import {
  ALLOWED_MEDIA_MIME_TYPES,
  getPublicMediaUrl,
} from '../../lib/supabase/storage'
import { CARD_IMAGE_WIDTH, buildTransformedImageUrl } from '../../lib/mediaUrl'

interface Message {
  type: 'success' | 'error'
  text: string
}

function dimensions(width: number | null, height: number | null): string {
  if (width == null || height == null) {
    return '—'
  }
  return `${width} × ${height}`
}

function MediaThumb({ media }: { media: AdminMedia }) {
  const [failed, setFailed] = useState(false)
  const [retryOriginal, setRetryOriginal] = useState(false)
  const publicUrl =
    media.type === 'image' && media.bucket && media.storage_path
      ? getPublicMediaUrl(media.bucket, media.storage_path)
      : null
  // Images are served through the transform endpoint at thumbnail width;
  // videos/files keep their original object URL because the render endpoint
  // cannot handle them.
  const transformedUrl = publicUrl ? buildTransformedImageUrl(publicUrl, CARD_IMAGE_WIDTH) : null
  const url = retryOriginal ? publicUrl : transformedUrl
  if (url && !failed) {
    return (
      <img
        className="admin-media-thumb"
        src={url}
        alt={media.original_name ?? ''}
        loading="lazy"
        decoding="async"
        onError={() => {
          // A failed transform must fall back to the real object bytes before
          // giving up, matching how the media library behaved before.
          if (transformedUrl && url !== publicUrl) {
            setRetryOriginal(true)
          } else {
            setFailed(true)
          }
        }}
      />
    )
  }
  return (
    <span className="admin-media-thumb admin-media-thumb--placeholder">
      {media.type === 'video' ? 'فيديو' : 'ملف'}
    </span>
  )
}

function toMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message: string }).message
    if (message === 'media-in-use') {
      return 'لا يمكن حذف هذه الوسيلة لأنها مستخدمة في مقال — أزل الملف من المقال أولاً.'
    }
    return message
  }
  return 'حدث خطأ غير متوقع'
}

export function AdminMediaPage() {
  const { session } = useAuth()
  const list = useAsyncData(getAdminMedia)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0 || !session?.user?.id || uploading) {
      return
    }
    setUploading(true)
    setMessage(null)
    try {
      const uploaded: AdminMedia[] = []
      for (const file of Array.from(files)) {
        uploaded.push(await uploadAdminMedia(file, session.user.id))
      }
      for (const media of uploaded) {
        void writeAdminAuditLog({
          actor_id: session.user.id,
          action: 'upload_media',
          table_name: 'media',
          row_id: media.id,
          new_value: { name: media.original_name ?? null, type: media.type },
        })
      }
      setMessage({
        type: 'success',
        text: uploaded.length > 1 ? 'تم رفع الوسائط بنجاح' : 'تم رفع الوسيلة بنجاح',
      })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toMessage(error) })
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setUploading(false)
    }
  }

  async function handleDelete(id: string) {
    if (busy || !session?.user?.id) {
      return
    }
    setBusy(`delete:${id}`)
    setMessage(null)
    try {
      const deleted = await deleteAdminMedia(id)
      void writeAdminAuditLog({
        actor_id: session.user.id,
        action: 'delete_media',
        table_name: 'media',
        row_id: id,
        new_value: { name: deleted?.original_name ?? null, type: deleted?.type ?? null },
      })
      setConfirmDeleteId(null)
      setMessage({ type: 'success', text: 'تم حذف الوسيلة' })
      list.reload()
    } catch (error) {
      setMessage({ type: 'error', text: toMessage(error) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="الوسائط">
        <div className="admin-media-upload">
          <input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_MEDIA_MIME_TYPES.join(',')}
            multiple
            hidden
            onChange={(e) => void handleUpload(e.target.files)}
          />
          <button
            type="button"
            className="admin-btn admin-btn--primary admin-btn--sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || !session?.user}
          >
            {uploading ? 'جاري الرفع...' : 'رفع وسائط'}
          </button>
        </div>
      </AdminPageHeader>

      {message && (
        <div
          className={`admin-editor__message admin-editor__message--${message.type}`}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : list.data.length === 0 ? (
        <AdminEmpty message="لا توجد وسائط حالياً — ارفع أول ملف" />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>معاينة</th>
                <th>اسم الملف</th>
                <th>النوع</th>
                <th>MIME</th>
                <th>الحجم</th>
                <th>الأبعاد</th>
                <th>المدة (ث)</th>
                <th>الحاوية</th>
                <th>مسار التخزين</th>
                <th>الرافع</th>
                <th>تاريخ الإنشاء</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((media) => (
                <tr key={media.id}>
                  <td>
                    <MediaThumb media={media} />
                  </td>
                  <td>{media.original_name ?? '—'}</td>
                  <td>{media.type}</td>
                  <td>{media.mime_type ?? '—'}</td>
                  <td>{formatBytes(media.size_bytes)}</td>
                  <td>{dimensions(media.width, media.height)}</td>
                  <td>{media.duration_seconds ?? '—'}</td>
                  <td>{media.bucket ?? '—'}</td>
                  <td>
                    <code className="admin-media-path">{media.storage_path}</code>
                  </td>
                  <td>{media.uploaderEmail ?? '—'}</td>
                  <td>{formatDateTime(media.created_at)}</td>
                  <td>
                    {confirmDeleteId === media.id ? (
                      <div className="admin-confirm">
                        <p className="admin-confirm__text">
                          هل أنت متأكد من حذف «{media.original_name ?? media.id}»؟
                        </p>
                        <div className="admin-confirm__actions">
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => void handleDelete(media.id)}
                            disabled={busy != null}
                          >
                            {busy === `delete:${media.id}`
                              ? 'جاري الحذف...'
                              : 'تأكيد الحذف'}
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={busy != null}
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => setConfirmDeleteId(media.id)}
                        disabled={busy != null}
                      >
                        حذف
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
