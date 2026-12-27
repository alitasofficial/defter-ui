import { useEffect, useState, type MouseEvent } from 'react'
import { componentsRoot } from '../routes'

export function entryUrl(name: string, tab = '', example = '') {
  return componentsRoot + '/' + name + (tab ? '/' + tab : '') + (example ? '?ornek=' + example : '')
}

export function useLibraryNavigation() {
  const [url, setUrl] = useState(() => new URL(location.href))
  const [query, setQuery] = useState('')
  const [, , name = '', tab = ''] = url.pathname.split('/')

  useEffect(() => {
    const restore = () => {
      setQuery('')
      setUrl(new URL(location.href))
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  function navigate(path: string) {
    if (path !== location.pathname + location.search) history.pushState(null, '', path)
    setQuery('')
    setUrl(new URL(location.href))
    window.scrollTo(0, 0)
  }

  // Only handle plain clicks on documentation links. The examples can link to the demo.
  function followLink(event: MouseEvent<HTMLElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]')
    if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) return
    if (link.pathname !== componentsRoot && !link.pathname.startsWith(componentsRoot + '/')) return
    event.preventDefault()
    navigate(link.pathname + link.search)
  }

  return { name, tab, example: url.searchParams.get('ornek'), query, setQuery, navigate, followLink }
}
