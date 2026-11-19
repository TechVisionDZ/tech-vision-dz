import { useEffect, useRef } from 'react'

interface ImageLightboxProps {
  src: string
  alt: string
  dialogLabel: string
  closeLabel: string
  onClose: () => void
}

// In-page image viewer. It mounts only after a visitor activates a cover or a
// gallery thumbnail, keeps the reading position (the overlay sits above the
// page, the article is never replaced), and closes from the button, the
// backdrop or Escape. Focus is moved into the dialog and restored on close.
export function ImageLightbox({
  src,
  alt,
  dialogLabel,
  closeLabel,
  onClose,
}: ImageLightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    closeRef.current?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [onClose])

  return (
    <div
      className="image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
      onClick={onClose}
    >
      <figure
        className="image-lightbox__figure"
        onClick={(event) => event.stopPropagation()}
      >
        <img className="image-lightbox__img" src={src} alt={alt} />
        <button
          ref={closeRef}
          type="button"
          className="image-lightbox__close"
          onClick={onClose}
          aria-label={closeLabel}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </figure>
    </div>
  )
}
