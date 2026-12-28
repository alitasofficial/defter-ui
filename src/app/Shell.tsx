import type { ReactNode } from 'react'
import Frame from '../layout/Frame'
import {
  Breadcrumbs,
  Dropdown,
  Icon,
  type MenuItem,
  type SidebarItem,
  type SidebarProps,
} from '../components'
import { menuGrouping, menuItems, menuSections } from '../domain/menu'
import { catalog, navItems, tableKeys, single, title } from '../domain/navigation'
import { Brand, DisplayModeMenu } from '../layout/Navigation'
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

function TopBar() {
  const { company, database, route, revision, mode, setMode, switchCompany, undo, reset, backup } =
    useDemo()
  const companies: MenuItem[] = [
    ...database.companies.map((c): MenuItem => ({
      label: c.name,
      icon: c.id === company.id ? 'check' : 'building-2',
      action: () => switchCompany(c.id),
    })),
    { label: 'Şirketleri yönet', icon: 'settings', href: '#businesses', divider: true },
    { label: 'Yeni şirket', icon: 'plus', href: '#businesses/new' },
  ]
  const profile: MenuItem[] = [
    { label: 'Şirketler', icon: 'building-2', href: '#businesses' },
    { label: 'Kullanıcılar', icon: 'users', href: '#users' },
    { label: 'Destek', icon: 'circle-help', href: '#help' },
    { label: 'Modüller', icon: 'sliders-horizontal', href: '#tabs-form' },
    { label: 'Şirket bilgileri', icon: 'building-2', href: '#business-details-form', divider: true },
    { label: 'İşlem geçmişi', icon: 'history', href: '#history' },
    { label: 'E-posta taslakları', icon: 'mail', href: '#emails' },
    { label: 'Son işlemi geri al', icon: 'undo-2', action: undo },
    { label: 'Yedek indir', icon: 'download', action: backup, divider: true },
    { label: 'Yedekten şirket ekle', icon: 'upload', href: '#businesses/import' },
    { label: 'Demoyu sıfırla', icon: 'rotate-ccw', action: reset, danger: true },
  ]
  return (
    <>
      <Dropdown label={company.name} align="left" items={companies} className="brand">
        <Brand name={company.name} />
        <i className="tri" />
      </Dropdown>
      <Crumb />
      <Search key={route.path + revision} />
      <DisplayModeMenu mode={mode} setMode={setMode} />
      <Dropdown className="drop userbtn" label={company.users[0].name} items={profile}>
        <Icon name="circle-user" />
        <span className="top-label">{company.users[0].name}</span>
        <i className="tri" />
      </Dropdown>
    </>
  )
}

function useDemoSidebar(): SidebarProps {
  const {
    company,
    route: { key },
    rows,
    num,
    temporary,
    reset,
  } = useDemo()
  const selected = menuItems.has(key) ? key : navItems[catalog[key]?.tab]?.[0] || key
  const list = company.visible.filter((k) => k !== 'tabs-form')
  if (!list.includes(selected) && tableKeys.includes(selected))
    list.splice(Math.max(1, list.length - 2), 0, selected)
  const { loose, groups } = menuSections(list, menuGrouping(company))
  function link(k: string): SidebarItem {
    const { name, icon } = menuItems.get(k)!
    return {
      href: '#' + k,
      label: name,
      icon: icon as SidebarItem['icon'],
      count: tableKeys.includes(k) ? num(rows(k).length, 0) : undefined,
    }
  }
  return {
    label: 'Ana menü',
    activeHref: '#' + selected,
    items: loose.map(link),
    groups: groups.map(({ title, modules }) => ({ title, items: modules.map(link) })),
    tools: { title: 'Araçlar', items: [link('tabs-form')] },
    footer: {
      label: temporary ? 'Geçici demo' : 'Yerel demo',
      action: <button onClick={reset}>Sıfırla</button>,
    },
  }
}

export default function Shell({ children }: { children: ReactNode }) {
  const { revision, temporary } = useDemo()
  const sidebar = useDemoSidebar()
  return (
    <Frame navigationKey={revision} header={<TopBar />} sidebar={sidebar}>
      {temporary && (
        <p role="alert" className="storage-warning">
          Tarayıcıya kayıt yapılamıyor. Bu sekmeyi kapatmadan önce profil menüsünden yedek indirin.
        </p>
      )}
      {children}
    </Frame>
  )
}
