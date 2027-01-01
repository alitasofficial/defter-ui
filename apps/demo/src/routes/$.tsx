import { createFileRoute, notFound, redirect } from '@tanstack/react-router'
import { componentsUrl } from '../urls'
import { demoHref } from '../site'

// Legacy paths can redirect, but never render a demo screen on their own.
export const Route = createFileRoute('/$')({
  beforeLoad: async ({ location }) => {
    const path = location.pathname + location.searchStr
    const docs = componentsUrl(path)
    if (docs && docs !== path) throw redirect({ href: docs, replace: true })
    const { aliases, catalog, demoUrl, isDemoPath } = await import('../domain/navigation')
    const first = location.pathname.split('/')[1]
    if (Object.hasOwn(aliases, first) || Object.hasOwn(catalog, first) || isDemoPath(first)) {
      const href = demoUrl(path)
      if (href !== path) throw redirect({ href: demoHref(href), replace: true })
    }
    throw notFound()
  },
})
