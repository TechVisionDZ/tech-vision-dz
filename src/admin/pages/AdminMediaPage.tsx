import { useRef, useState } from 'react'
import {
  deleteAdminMedia,
  getAdminMedia,
  uploadAdminMedia,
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
import { getPublicMediaUrl } from '../../lib/supabase/storage'

function dimensions(width: number | null, height: number | null): string {
  if (width == null || height == null) {
    return '—'
  }
  return `${width} × ${height}`
}

function MediaThumb({ media }: { media: AdminMedia }) {
  if (media.type === 'image' && media.bucket && media.storage_path) {
    const url = getPublicMediaUrl(media.bucket, media.storage_path)
    if (url) {
      return (
        <img
          className="admin-media-thumb"
          src={url}
          alt={media.original_name ?? ''}
          loading="lazy"
        />
      )
    }
  }
  return (
    <span className="admin-media-thumb admin-media-thumb--placeholder">
      {media.type === 'video' ? 'فيديو' : 'ملف'}
    </span>
  )
}

function toErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    return (error as { message: string }).message
  }
  return 'حدث خطأ غير متوقع'
}

export function AdminMediaPage() {
  const { session } = useAuth()
  const list = useAsyncData(getAdminMedia)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0 || !session?.user?.id || uploading) {
      return
    }
    setUploading(true)
    setUploadError(null)
    try {
      for (const file of Array.from(files)) {
        await uploadAdminMedia(file, session.user.id)
      }
      list.reload()
    } catch (error) {
      setUploadError(toErrorMessage(error))
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setUploading(false)
    }
  }

  async function handleDelete(id: string) {
    if (deletingId) {
      return
    }
    setDeletingId(id)
    setDeleteError(null)
    try {
      await deleteAdminMedia(id)
      list.reload()
    } catch (error) {
      setDeleteError(toErrorMessage(error))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="admin-page">
      <AdminPageHeader title="الوسائط">
        <div className="admin-media-upload">
          <input
            ref={fileInputRef}
            type="file"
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
          {uploadError && (
            <span className="admin-media-upload__error" role="alert">
              {uploadError}
            </span>
          )}
        </div>
      </AdminPageHeader>

      {list.loading ? (
        <AdminLoading />
      ) : list.error || !list.data ? (
        <AdminError onRetry={list.reload} />
      ) : list.data.length === 0 ? (
        <AdminEmpty message="لا توجد وسائط حالياً — ارفع أول ملف" />
      ) : (
        <div className="admin-table-wrap">
          {deleteError && (
            <div className="admin-state admin-state--error" role="alert">
              <p className="admin-state__title">{deleteError}</p>
            </div>
          )}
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
                    {deletingId === media.id ? (
                      <span className="admin-media-upload__error">
                        جاري الحذف...
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => void handleDelete(media.id)}
                        disabled={deletingId != null}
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