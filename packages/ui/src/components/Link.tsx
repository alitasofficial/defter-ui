import { createContext, useContext, type ComponentProps } from 'react'

// Optional client navigation. A plain anchor works in every other React host.
export const NavigationContext = createContext<((href: string) => void) | null>(null)

export function Link({ href, onClick, ...props }: ComponentProps<'a'>) {
  const navigate = useContext(NavigationContext)
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event)
        const anchor = event.currentTarget
        if (
          !navigate ||
          !href?.startsWith('/') ||
          href.startsWith('//') ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          (anchor.target && anchor.target !== '_self') ||
          anchor.hasAttribute('download') ||
          anchor.origin !== window.location.origin
        )
          return
        event.preventDefault()
        navigate(href)
      }}
    />
  )
}
