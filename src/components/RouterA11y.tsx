import { useScrollRestoration } from '../hooks/useScrollRestoration'
import { RouteAnnouncer } from './RouteAnnouncer'

// Router-level accessibility wiring: focus + announcement on navigation, and
// scroll reset/restoration. Rendered once inside BrowserRouter.
export function RouterA11y() {
  useScrollRestoration()
  return <RouteAnnouncer />
}
