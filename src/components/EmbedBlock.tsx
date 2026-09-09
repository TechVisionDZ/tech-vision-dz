import { useEffect, useRef, useState } from 'react'
import type { ValidEmbed } from '../lib/embeds/types'
import { buildEmbedRender, embedPlatformLabel } from '../lib/embeds/render'

interface EmbedBlockProps {
  embed: ValidEmbed
}

type EmbedStatus = 'hidden' | 'loading' | 'ok' | 'failed'

const LOAD_TIMEOUT_MS = 20000

export function EmbedBlock({ embed }: EmbedBlockProps) {
  const render = buildEmbedRender(embed)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [status, setStatus] = useState<EmbedStatus>('hidden')

  // Lazy loading: the external platform resources only load once the block is
  // near the viewport (or the user explicitly requests it). When Intersection
  // Observer is unavailable the plain click-to-load placeholder remains, so the
  // embeds never fail closed.
  useEffect(() => {
    const node = containerRef.current
    if (status !== 'hidden' || !node || typeof IntersectionObserver === 'undefined') {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStatus('loading')
          observer.disconnect()
        }
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [status])

  // If the iframe never loads (blocked third party, network issue), degrade to
  // the plain fallback instead of leaving a dead box in the article.
  useEffect(() => {
    if (status !== 'loading') {
      return
    }
    const timer = window.setTimeout(() => setStatus('failed'), LOAD_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [status])

  const platformName = embedPlatformLabel(render.platform)

  if (status === 'hidden') {
    return (
      <div className="embed-block" ref={containerRef}>
        <div className="embed-block_placeholder">
          <p className="embed-block_placeholder__label">
            محتوى مضمّن من {platformName}
          </p>
          <button
            type="button"
            className="embed-block_placeholder__button"
            onClick={() => setStatus('loading')}
          >
            تحميل المحتوى المضمّن
          </button>
        </div>
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div className="embed-block" ref={containerRef} role="status">
        <div className="embed-block_fallback">
          <p className="embed-block_fallback__title">تعذّر تحميل المحتوى المضمّن.</p>
          <a
            className="embed-block_fallback__link"
            href={render.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
          >
            افتح المنشور الأصلي
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="embed-block" ref={containerRef}>
      <iframe
        className={`embed-block_frame${
          render.platform === 'youtube' ? ' embed-block_frame--video' : ''
        }`}
        src={render.frameSrc}
        title={`محتوى مضمّن من ${platformName}`}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        allowFullScreen
        onLoad={() => {
          if (render.platform !== 'x') {
            setStatus('ok')
          }
        }}
      />
    </div>
  )
}