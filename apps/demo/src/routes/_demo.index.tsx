import { createFileRoute, redirect } from '@tanstack/react-router'
import { componentsUrl } from '../urls'
import Summary from '../features/pages/Summary'

export const Route = createFileRoute('/_demo/')({
  beforeLoad: async ({ location }) => {
    // Resolve old bookmarks before mounting the company provider.
    if (!location.hash) return
    const catalog = componentsUrl(location.hash)
    const href = catalog ?? (await import('../domain/navigation')).demoUrl(location.hash)
    // Only the catalog is server-rendered. A legacy hash isn't sent to the server,
    // so fetch its canonical document instead of hydrating it against the demo shell.
    throw redirect({ href, replace: true, reloadDocument: !!catalog })
  },
  component: Summary,
})
