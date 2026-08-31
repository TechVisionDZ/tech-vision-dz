interface ShareButtonsProps {
  url: string
  title: string
}

const BUTTON_BASE =
  'inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2'

function copyToClipboard(text: string): void {
  void navigator.clipboard.writeText(text)
}

export function ShareButtons({ url, title }: ShareButtonsProps) {
  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  return (
    <div className="share-buttons">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${BUTTON_BASE} share-buttons__btn share-buttons__btn--facebook`}
        aria-label="مشاركة على فيسبوك"
      >
        فيسبوك
      </a>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${BUTTON_BASE} share-buttons__btn share-buttons__btn--x`}
        aria-label="مشاركة على X"
      >
        X
      </a>
      <a
        href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${BUTTON_BASE} share-buttons__btn share-buttons__btn--whatsapp`}
        aria-label="مشاركة على واتساب"
      >
        واتساب
      </a>
      <a
        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${BUTTON_BASE} share-buttons__btn share-buttons__btn--telegram`}
        aria-label="مشاركة على تيليغرام"
      >
        تيليغرام
      </a>
      <button
        type="button"
        className={`${BUTTON_BASE} share-buttons__btn share-buttons__btn--copy`}
        onClick={() => copyToClipboard(url)}
        aria-label="نسخ الرابط"
      >
        نسخ الرابط
      </button>
    </div>
  )
}
