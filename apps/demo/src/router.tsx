import { createRouter } from '@tanstack/react-router'
import { createIsomorphicFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { routeTree } from './routeTree.gen'
import { isSite, siteRewrite } from './site'

const documentNonce = createIsomorphicFn()
  .server(() => {
    if (!import.meta.env.PROD) return
    const nonce = crypto.randomUUID().replaceAll('-', '')
    setResponseHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'nonce-" + nonce + "'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
      ].join('; '),
    )
    setResponseHeader('Cache-Control', 'no-cache')
    setResponseHeader('X-Content-Type-Options', 'nosniff')
    setResponseHeader('X-Robots-Tag', 'noindex, nofollow')
    setResponseHeader('Referrer-Policy', 'no-referrer')
    setResponseHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    return nonce
  })
  .client(() => document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce)

export function getRouter() {
  return createRouter({
    routeTree,
    rewrite: isSite() ? siteRewrite : undefined,
    scrollRestoration: true,
    ssr: { nonce: documentNonce() },
    defaultPendingComponent: () => <p role="status">Yükleniyor…</p>,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
