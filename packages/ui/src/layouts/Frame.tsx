import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useDefter } from '../provider.js'
import { Icon } from '../components/Icon.js'
import { Sidebar, type SidebarProps } from '../components/Sidebar.js'

export type FrameProps = {
  header: ReactNode
  sidebar: SidebarProps
  navigationKey: string | number
  children: ReactNode
}

// The two entry points share the responsive frame, never each other's menus or data.
export default function Frame({ header, sidebar, navigationKey, children }: FrameProps) {
  const { t } = useDefter()
  const [mobile, setMobile] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const rail = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    setMobile(false)
  }, [navigationKey])
  useLayoutEffect(() => {
    if (!mobile) return
    const wide = window.matchMedia('(min-width: 821px)')
    const close = () => setMobile(false)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close()
        toggle.current?.focus()
      }
    }
    document.addEventListener('keydown', escape)
    wide.addEventListener('change', close)
    return () => {
      document.removeEventListener('keydown', escape)
      wide.removeEventListener('change', close)
    }
  }, [mobile])
  useLayoutEffect(() => {
    const selected = rail.current?.querySelector<HTMLElement>('a[aria-current="page"]')
    selected?.scrollIntoView({ block: 'nearest' })
    if (mobile) (selected ?? rail.current?.querySelector('a'))?.focus({ preventScroll: true })
  }, [navigationKey, mobile])

  return (
    <div className="defter-frame" data-menu-open={mobile || undefined}>
      <header
        id="top"
        onFocus={(event) => {
          if (mobile && event.target instanceof HTMLInputElement) setMobile(false)
        }}
      >
        <button
          id="menuToggle"
          ref={toggle}
          onClick={() => setMobile(!mobile)}
          aria-label={t('menu.open', 'Menü')}
          aria-controls="rail"
          aria-expanded={mobile}
        >
          <Icon name={mobile ? 'x' : 'menu'} size="large" />
        </button>
        {header}
      </header>
      <div id="dim" hidden={!mobile} onClick={() => setMobile(false)} />
      <aside
        id="rail"
        ref={rail}
        onClick={(event) => {
          if ((event.target as Element).closest('a')) setMobile(false)
        }}
      >
        <Sidebar {...sidebar} />
      </aside>
      <main id="main" inert={mobile}>
        {children}
      </main>
    </div>
  )
}
