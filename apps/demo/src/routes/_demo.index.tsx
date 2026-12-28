import { createFileRoute, redirect } from '@tanstack/react-router'
import { componentsUrl } from '../urls'
import Summary from '../features/pages/Summary'

export const Route = createFileRoute('/_demo/')({
  beforeLoad: async ({ location }) => {
    // Resolve old bookmarks before mounting the company provider.
    if (!location.hash) return
    const catalog = componentsUrl(location.hash)
    const href = catalog ?? (await import('../domain/navigation')).demoUrl(location.hash)
    throw redirect({ href, replace: true })
  },
  component: Summary,
})
