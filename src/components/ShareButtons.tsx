interface ShareButtonsProps {
  url: string
  title: string
}

// The visual styles live in src/pages/pages.css (.share-buttons__btn and
// variants). No Tailwind is configured in this project, so no utility classes
// are used here.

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
        className="share-buttons__btn share-buttons__btn--facebook"
        aria-label="مشاركة على فيسبوك"
      >
        فيسبوك
      </a>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-buttons__btn share-buttons__btn--x"
        aria-label="مشاركة على X"
      >
        X
      </a>
      <a
        href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-buttons__btn share-buttons__btn--whatsapp"
        aria-label="مشاركة على واتساب"
      >
        واتساب
      </a>
      <a
        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-buttons__btn share-buttons__btn--telegram"
        aria-label="مشاركة على تيليغرام"
      >
        تيليغرام
      </a>
      <button
        type="button"
        className="share-buttons__btn share-buttons__btn--copy"
        onClick={() => copyToClipboard(url)}
        aria-label="نسخ الرابط"
      >
        نسخ الرابط
      </button>
    </div>
  )
}
