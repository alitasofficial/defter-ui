import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestUrl } from '@tanstack/react-start/server'
import { menuGroups } from './domain/modules.json'
import { standalonePages } from './urls'

// The site and the standalone demo share one build. Never infer the mode from a
// browser preference: the server and the hydrating router must agree.
export const isSite = createIsomorphicFn()
  .server(() => process.env.DEFTER_SITE === '1' || /^\/showcase(?:\/|$)/.test(getRequestUrl().pathname))
  .client(() => document.documentElement.hasAttribute('data-defter-site'))

export const showcaseRoot = '/showcase'
const summaryPath = '/showcase/ozet'

// Never redirect a missing page, asset or new site section into the demo.
const demoRoots = new Set([
  '',
  'modules',
  'period',
  ...standalonePages,
  ...menuGroups.flatMap((group) => group.modules),
])
function isDemoAddress(path: string) {
  return path.startsWith('/') && demoRoots.has(path.split(/[/#?]/, 2)[1])
}

export function showcaseUrl(path: string) {
  return /^\/(?:[?#]|$)/.test(path) ? summaryPath + path.slice(1) : showcaseRoot + path
}

export function demoHref(path: string) {
  return isSite() && isDemoAddress(path) ? showcaseUrl(path) : path
}

export function demoPath(path: string) {
  if (path === summaryPath) return '/'
  if (!path.startsWith(showcaseRoot + '/')) return path
  const internal = path.slice(showcaseRoot.length)
  return isDemoAddress(internal) ? internal : path
}

// Keep the original route tree, history state and form keys inside the demo.
// Only the public addresses change; the catalogue and the guide stay independent.
export const siteRewrite = {
  input({ url }: { url: URL }) {
    const path = url.pathname.replace(/\/+$/, '') || '/'
    url.pathname = path === '/' ? '/landing' : demoPath(path)
    return url
  },
  output({ url }: { url: URL }) {
    // TanStack also compares the original, internal URL with history.
    // Mutating it would make clicking the current page add another entry.
    const publicUrl = new URL(url)
    if (url.pathname === '/landing') publicUrl.pathname = '/'
    else if (isDemoAddress(url.pathname)) publicUrl.pathname = showcaseUrl(url.pathname)
    return publicUrl
  },
}
