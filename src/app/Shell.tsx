import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Breadcrumbs, Dropdown, Icon, type MenuItem } from '../components'
import { catalog, navItems, tableKeys, modes, single, title } from '../domain/navigation'
import type { Mode } from '../domain/types'
import { useDemo } from './Demo'
import Search from './Search'

function Crumb() {
  const {
    route: { key, action, id },
    get,
  } = useDemo()
  const record = get(key, id)
  const inModule = tableKeys.includes(key)
  const back =
    inModule && action
      ? key
      : key === 'transactions'
        ? 'summary-view'
        : catalog[key]?.tab === 37 && key !== 'reports'
          ? 'reports'
          : catalog[key]?.tab === 38 && key !== 'settings'
            ? 'settings'
            : key === 'packing-list'
              ? 'shipments'
              : ''
  const heading =
    action === 'new'
      ? 'Yeni ' + single(key)
      : action === 'edit'
        ? single(key) + ' · Düzenle'
        : action === 'lines'
          ? 'Satırlar'
          : action === 'virman'
            ? 'Yeni virman'
            : record?.name || record?.ref || title(key)
  return (
    <Breadcrumbs items={back ? [{ label: title(back), href: '#' + back }, { label: heading }] : []} />
  )
}

function TopBar({ mobile, toggle }: { mobile: boolean; toggle: () => void }) {
  const { company, database, route, revision, setMode, switchCompany, undo, reset, backup } = useDemo()
  const companies: MenuItem[] = [
    ...database.companies.map((c): MenuItem => ({
      label: c.name,
      icon: c.id === company.id ? 'check' : 'building-2',
      action: () => switchCompany(c.id),
    })),
    { label: 'Şirketleri yönet', icon: 'settings', href: '#businesses', divider: true },
    { label: 'Yeni şirket', icon: 'plus', href: '#businesses/new' },
  ]
  const modeOptions = Object.entries(modes).map(([k, v]): MenuItem => ({
    label: v,
    icon: database.mode === k ? 'check' : 'monitor',
    action: () => setMode(k as Mode),
  }))
  const profile: MenuItem[] = [
    { label: 'Şirketler', icon: 'building-2', href: '#businesses' },
    { label: 'Kullanıcılar', icon: 'users', href: '#users' },
    { label: 'Destek', icon: 'circle-help', href: '#help' },
    { label: 'Modüller', icon: 'sliders-horizontal', href: '#tabs-form' },
    { label: 'Komponentler', icon: 'blocks', href: '#komponentler' },
    { label: 'Şirket bilgileri', icon: 'building-2', href: '#business-details-form', divider: true },
    { label: 'İşlem geçmişi', icon: 'history', href: '#history' },
    { label: 'E-posta taslakları', icon: 'mail', href: '#emails' },
    { label: 'Son işlemi geri al', icon: 'undo-2', action: undo },
    { label: 'Yedek indir', icon: 'download', action: backup, divider: true },
    { label: 'Yedekten şirket ekle', icon: 'upload', href: '#businesses/import' },
    { label: 'Demoyu sıfırla', icon: 'rotate-ccw', action: reset, danger: true },
  ]
  return (
    <header id="top">
      <button
        id="menuToggle"
        onClick={toggle}
        aria-label="Menü"
        aria-controls="rail"
        aria-expanded={mobile}
      >
        <Icon name={mobile ? 'x' : 'menu'} size={19} />
      </button>
      <Dropdown label={company.name} align="left" items={companies} className="brand">
        <img width="21" height="22" src="/defter.svg" alt="" />
        <span className="brand-name">{company.name}</span>
        <i className="tri" />
      </Dropdown>
      <Crumb />
      <Search key={route.path + revision} />
      <Dropdown className="drop" label={modes[database.mode]} items={modeOptions}>
        <Icon name="monitor" />
        <span className="top-label">{modes[database.mode]}</span>
        <i className="tri" />
      </Dropdown>
      <Dropdown className="drop userbtn" label={company.users[0].name} items={profile}>
        <Icon name="circle-user" />
        <span className="top-label">{company.users[0].name}</span>
        <i className="tri" />
      </Dropdown>
    </header>
  )
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const {
    company,
    route: { key },
    rows,
    num,
    temporary,
    reset,
  } = useDemo()
  const nav = useRef<HTMLElement>(null)
  const selected = navItems[catalog[key]?.tab]?.[0] || key
  const list = company.visible.filter((k) => k !== 'tabs-form')
  if (!list.includes(selected) && tableKeys.includes(selected))
    list.splice(Math.max(1, list.length - 2), 0, selected)
  useLayoutEffect(() => {
    nav.current?.querySelector('.active')?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  function link(k: string, label: string, icon: string) {
    const active = selected === k || key === k
    return (
      <a
        key={k}
        href={'#' + k}
        aria-current={active ? 'page' : undefined}
        className={active ? 'active' : ''}
        onClick={onNavigate}
      >
        <Icon name={icon} size={14} />
        <span>{label}</span>
        {tableKeys.includes(k) && <span className="count">{num(rows(k).length, 0)}</span>}
      </a>
    )
  }
  return (
    <aside id="rail">
      <nav ref={nav} aria-label="Ana menü">
        {list.map((k) => {
          const item = navItems.find((n) => n[0] === k)
          return item && link(k, item[1], item[2])
        })}
      </nav>
      <div className="rail-tools">
        <nav aria-label="Araçlar">
          {link('tabs-form', 'Modüller', 'sliders-horizontal')}
          {link('komponentler', 'Komponentler', 'blocks')}
        </nav>
        <div className="rail-end">
          <span>{temporary ? 'Geçici demo' : 'Yerel demo'}</span>
          <button onClick={reset}>Sıfırla</button>
        </div>
      </div>
    </aside>
  )
}

export default function Shell({ children }: { children: ReactNode }) {
  const { revision, temporary } = useDemo()
  const [mobile, setMobile] = useState(false)
  useLayoutEffect(() => {
    setMobile(false)
  }, [revision])
  useLayoutEffect(() => {
    document.body.classList.toggle('show-menu', mobile)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobile(false)
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [mobile])
  return (
    <>
      <TopBar mobile={mobile} toggle={() => setMobile(!mobile)} />
      <div id="dim" hidden onClick={() => setMobile(false)} />
      <Sidebar onNavigate={() => setMobile(false)} />
      <main id="main">
        {temporary && (
          <p role="alert" className="storage-warning">
            Tarayıcıya kayıt yapılamıyor. Bu sekmeyi kapatmadan önce profil menüsünden yedek indirin.
          </p>
        )}
        {children}
      </main>
    </>
  )
}
