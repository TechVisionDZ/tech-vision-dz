const MONETAG_SCRIPT_ID = 'monetag-in-page-push'

export function loadMonetagScript(): void {
  if (document.getElementById(MONETAG_SCRIPT_ID)) {
    return
  }

  const script = document.createElement('script')
  script.id = MONETAG_SCRIPT_ID
  script.dataset.zone = '11928500'
  script.src = 'https://nap5k.com/tag.min.js'
  document.head.appendChild(script)
}