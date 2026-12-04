import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import './components/design-system.css'
import './components/components.css'
import './pages/pages.css'
import './tailwind.css'
import App from './App.tsx'
import { cleanupRemovedVendorIntegrations } from './lib/vendor-integration-cleanup'

// Unregisters the removed advertising push service worker and clears the
// legacy tracking keys left behind by the deleted trackers. Fire-and-forget: it
// can never throw, and startup must not wait on it.
void cleanupRemovedVendorIntegrations()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
