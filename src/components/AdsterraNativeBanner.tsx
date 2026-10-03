import { useEffect } from 'react'

const ADSTER_SCRIPT_SRC = 'https://bauval.org/21/36177bdf1eecc321c02ccbb89be0faf3'
const ADSTER_CONTAINER_ID = 'container-36177bdf1eecc321c02ccbb89be0faf3'

export function AdsterraNativeBanner() {
  useEffect(() => {
    const container = document.getElementById(ADSTER_CONTAINER_ID)
    if (!container) {
      return
    }

    const selector = `script[src="${ADSTER_SCRIPT_SRC}"]`
    const existingScript = document.querySelector(selector)
    if (existingScript) {
      return
    }

    const scriptEl = document.createElement('script')
    scriptEl.async = true
    scriptEl.src = ADSTER_SCRIPT_SRC
    scriptEl.setAttribute('data-cfasync', 'false')

    container.parentNode?.insertBefore(scriptEl, container)

    return () => {}
  }, [])

  return (
    <div className="adsterra-native-banner" style={{ overflow: 'hidden', width: '100%' }}>
      <div id={ADSTER_CONTAINER_ID} />
    </div>
  )
}
