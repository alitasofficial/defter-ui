import { createRootRoute, HeadContent, Outlet, Scripts, useNavigate } from '@tanstack/react-router'
import { EmptyState, LinkButton } from '@defter/ui'
import { NavigationContext } from '@defter/ui/shell'
import '@defter/ui/styles.css'
import type { ReactNode } from 'react'
import { demoHref, isSite } from '../site'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'robots', content: 'noindex,nofollow' },
      { name: 'theme-color', content: '#f8f9fa' },
      { title: 'Defter UI' },
    ],
    links: [{ rel: 'icon', href: '/defter.svg', type: 'image/svg+xml' }],
  }),
  shellComponent: Document,
  component: Navigation,
  notFoundComponent: () => (
    <EmptyState
      title="Sayfa bulunamadı"
      action={<LinkButton href={demoHref('/')}>Özete dön</LinkButton>}
    />
  ),
})

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" data-defter-ui="" data-defter-site={isSite() ? '' : undefined}>
      <head>
        <HeadContent />
      </head>
      <body>
        <div id="root">{children}</div>
        <Scripts />
      </body>
    </html>
  )
}

function Navigation() {
  const navigate = useNavigate()
  return (
    <NavigationContext value={(href) => void navigate({ href: demoHref(href) })}>
      <Outlet />
    </NavigationContext>
  )
}
