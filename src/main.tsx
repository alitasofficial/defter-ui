import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { componentsUrl } from './routes'
import './styles/fonts.css'
import './styles/theme.css'
import './styles/controls.css'
import './styles/sidebar.css'

// Old bookmarks may carry the component, tab and example entirely in the hash.
const docs = componentsUrl(location.hash) || componentsUrl(location.pathname + location.search)
if (docs && docs !== location.pathname + location.search + location.hash) {
  history.replaceState(null, '', docs)
}
const Root = docs ? lazy(() => import('./library/Library')) : lazy(() => import('./app/AccountingDemo'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<p role="status">Yükleniyor…</p>}>
      <Root />
    </Suspense>
  </StrictMode>,
)
