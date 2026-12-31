import type { ReactNode } from 'react'
import { Link } from './Link.js'
import { Icon, type IconName } from './Icon.js'

export type SidebarItem = {
  href: string
  label: string
  icon: IconName
  count?: string | number
}

export type SidebarGroup = { title: string; items: readonly SidebarItem[] }

export type SidebarProps = {
  label: string
  activeHref?: string
  items?: readonly SidebarItem[]
  groups?: readonly SidebarGroup[]
  footer?: { label: string; action?: ReactNode }
}

export function Sidebar({ label, activeHref, items, groups, footer }: SidebarProps) {
  function link(item: SidebarItem) {
    const active = item.href === activeHref
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={active ? 'active' : undefined}
      >
        <Icon name={item.icon} size="small" />
        <span>{item.label}</span>
        {item.count != null && <span className="count">{item.count}</span>}
      </Link>
    )
  }

  return (
    <div className="sidebar">
      <nav aria-label={label}>
        {items?.map(link)}
        {groups?.map(({ title, items }) =>
          items.length ? (
            <div key={title} role="group" aria-label={title}>
              <h2>{title}</h2>
              {items.map(link)}
            </div>
          ) : null,
        )}
      </nav>
      {footer && (
        <div className="rail-end">
          <span>{footer.label}</span>
          {footer.action}
        </div>
      )}
    </div>
  )
}
