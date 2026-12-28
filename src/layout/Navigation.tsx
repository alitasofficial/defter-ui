import type { ComponentProps, Ref } from 'react'
import { Dropdown, Icon, type MenuItem } from '../components'
import type { Mode } from '../domain/types'
import { modes } from './useDisplayMode'

export function Brand({ name }: { name: string }) {
  return (
    <>
      <img width="21" height="22" src="/defter.svg" alt="" />
      <span className="brand-name">{name}</span>
    </>
  )
}

export function HeaderSearch({
  containerRef,
  children,
  ...input
}: ComponentProps<'input'> & { containerRef?: Ref<HTMLDivElement> }) {
  return (
    <div className="header-search" ref={containerRef}>
      <Icon name="search" size={13} />
      <input type="search" autoComplete="off" placeholder="Ara…" {...input} />
      <kbd>{/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
      {children}
    </div>
  )
}

export function DisplayModeMenu({ mode, setMode }: { mode: Mode; setMode: (value: Mode) => void }) {
  const options = Object.entries(modes).map(([key, label]): MenuItem => ({
    label,
    icon: mode === key ? 'check' : 'monitor',
    action: () => setMode(key as Mode),
  }))
  return (
    <Dropdown className="drop" label={modes[mode]} items={options}>
      <Icon name="monitor" />
      <span className="top-label">{modes[mode]}</span>
      <i className="tri" />
    </Dropdown>
  )
}

type RailLinkProps = {
  href: string
  icon: string
  label: string
  active: boolean
  count?: string | number
}

export function RailLink({ href, icon, label, active, count }: RailLinkProps) {
  return (
    <a href={href} aria-current={active ? 'page' : undefined} className={active ? 'active' : ''}>
      <Icon name={icon} size={14} />
      <span>{label}</span>
      {count != null && <span className="count">{count}</span>}
    </a>
  )
}
