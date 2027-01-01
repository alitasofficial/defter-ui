import type { ReactNode } from 'react'
import { Icon, Link, type IconName } from '@defter/ui'
import { NavigationContext } from '@defter/ui/shell'
import mark from './mark.svg?inline'
import stylesheet from './docs.css?url'

// Reuse the guide's existing shell, typography and card layout on the two entry pages.
// The guide stylesheet is only linked while one of these pages is open.
export const siteLinks = [{ rel: 'stylesheet', href: stylesheet }]

const menu = [
  ['/components', 'Bileşenler'],
  ['/showcase', 'Showcase'],
  ['/docs/', 'Dokümantasyon'],
] as const

export function Site({ children, current }: { children: ReactNode; current: '/' | '/showcase' }) {
  return (
    <NavigationContext value={null}>
      <div className="ref-shell">
        <Link className="ref-skip" href="#icerik">
          İçeriğe geç
        </Link>
        <header className="ref-top">
          <div className="ref-top-row">
            <Link className="ref-brand" href="/" aria-current={current === '/' ? 'page' : undefined}>
              <img src={mark} alt="" width="32" height="32" />
              Defter&nbsp;UI
            </Link>
            <nav className="ref-links" aria-label="Ana menü">
              {menu.map(([path, title]) => (
                <Link key={path} aria-current={current === path ? 'page' : undefined} href={path}>
                  {title}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <div id="main">
          <main className="ref-article" id="icerik" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </NavigationContext>
  )
}

export type SiteLink = { title: string; icon: IconName; href: string; caption?: string }

export function Directory({
  title,
  items,
  more,
}: {
  title: string
  items: readonly SiteLink[]
  more?: { href: string; label: string }
}) {
  return (
    <section>
      <div className="ref-title">
        <h2>{title}</h2>
        {more && (
          <Link href={more.href}>
            {more.label} <Icon name="arrow-right" size="small" />
          </Link>
        )}
      </div>
      <div className="ref-cards">
        {items.map((item) => (
          <Link key={item.href} href={item.href}>
            <div>
              <Icon name={item.icon} size="large" />
              <Icon name="arrow-up-right" />
            </div>
            <strong>{item.title}</strong>
            {item.caption && <code>{item.caption}</code>}
          </Link>
        ))}
      </div>
    </section>
  )
}
