import { useEffect, useState } from 'react'
import type { ValidEmbed } from '../lib/embeds/types'
import { buildEmbedRender, embedPlatformLabel } from '../lib/embeds/render'

interface EmbedBlockProps {
  embed: ValidEmbed
}

type EmbedStatus = 'idle' | 'loading' | 'ok' | 'failed'

const LOAD_TIMEOUT_MS = 20000

// Privacy model: nothing leaves the page until the visitor activates the block.
// Rendering an iframe is itself the request that hands the visitor's IP address,
// referrer and any platform cookies to a third party, so the frame is only
// mounted after an explicit click. There is deliberately no viewport-triggered
// loading and no persisted consent flag: activating one embed says nothing
// about the next one.
export function EmbedBlock({ embed }: EmbedBlockProps) {
  const render = buildEmbedRender(embed)
  const [status, setStatus] = useState<EmbedStatus>('idle')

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

  if (status === 'idle') {
    return (
      <div className="embed-block">
        <div className="embed-block_placeholder">
          <p className="embed-block_placeholder__label">
            محتوى مضمّن من {platformName}
          </p>
          <p className="embed-block_placeholder__note">
            لا يتصل هذا القسم بـ{platformName} إلا بعد ضغطك على الزر أدناه. عند
            التحميل يتصل متصفحك بخوادم المنصة وقد يطّلع مزودها على عنوان IP
            الخاص بك.
          </p>
          <button
            type="button"
            className="embed-block_placeholder__button"
            onClick={() => setStatus('loading')}
          >
            تحميل المحتوى المضمّن
          </button>
          <a
            className="embed-block_placeholder__link"
            href={render.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
          >
            مشاهدة على {platformName}
          </a>
        </div>
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div className="embed-block" role="status">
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
    <div className="embed-block">
      {status === 'loading' && (
        <p className="embed-block_status" role="status">
          جارٍ تحميل المحتوى المضمّن…
        </p>
      )}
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
