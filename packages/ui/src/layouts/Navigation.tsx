import { useEffect, useState, type ComponentProps, type Ref } from 'react'
import { useDefter } from '../provider.js'
import { Dropdown, type MenuItem } from '../components/overlays.js'
import { Icon } from '../components/Icon.js'
import { modes, type Mode } from '../hooks/useDisplayMode.js'

export function Brand({ name, logo, alt = '' }: { name: string; logo?: string; alt?: string }) {
  return (
    <>
      {logo && <img width="21" height="22" src={logo} alt={alt} />}
      <span className="brand-name">{name}</span>
    </>
  )
}

export function HeaderSearch({
  containerRef,
  children,
  ...input
}: ComponentProps<'input'> & { containerRef?: Ref<HTMLDivElement> }) {
  const { t } = useDefter()
  const [shortcut, setShortcut] = useState<string>()
  useEffect(() => {
    setShortcut(/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl')
  }, [])
  return (
    <div className="header-search" ref={containerRef}>
      <Icon name="search" size="small" />
      <input
        type="search"
        autoComplete="off"
        placeholder={t('common.search', 'Ara…')}
        {...input}
        disabled={!shortcut || input.disabled}
        aria-keyshortcuts="Control+K Meta+K"
      />
      <kbd>{shortcut ?? 'Ctrl'} K</kbd>
      {children}
    </div>
  )
}

export function DisplayModeMenu({ mode, setMode }: { mode: Mode; setMode: (value: Mode) => void }) {
  const { t } = useDefter()
  const options = Object.entries(modes).map(([key, label]): MenuItem => ({
    label: t('mode.' + key, label),
    icon: mode === key ? 'check' : 'monitor',
    action: () => setMode(key as Mode),
  }))
  return (
    <Dropdown className="drop" label={t('mode.' + mode, modes[mode])} items={options}>
      <Icon name="monitor" />
      <span className="top-label">{t('mode.' + mode, modes[mode])}</span>
      <i className="tri" />
    </Dropdown>
  )
}
