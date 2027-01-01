import {
  catalog,
  demoTables,
  demoUrl,
  invoices,
  navItems,
  newPaperTitle,
  single,
  title,
} from '../domain/navigation'
import { Brand, DisplayModeMenu, Frame } from '@defter/ui/shell'
import {
  Breadcrumbs,
  Button,
  Dropdown,
  Icon,
  type MenuItem,
  type SidebarItem,
  type SidebarProps,
} from '@defter/ui'
import type { ReactNode } from 'react'
import { menuGrouping, menuItems, menuSections, orderedModules } from '../domain/menu'
import { useDemo } from './Demo'
import { demoHref } from '../site'
import Search from './Search'

function menuHref(key: string) {
  return demoHref(demoUrl(key))
}

function Crumb() {
  const {
    route: { key, action, id },
    get,
    label,
  } = useDemo()
  const inModule = demoTables.includes(key)
  const back =
    inModule && action
      ? key
      : key === 'transactions'
        ? 'summary-view'
        : catalog[key]?.tab === 37 && key !== 'reports'
          ? 'reports'
          : catalog[key]?.tab === 38 && key !== 'settings'
            ? 'settings'
            : ''
  if (!back) return <Breadcrumbs items={[{ label: title(key) }]} />

  function currentLabel() {
    if (key === 'papers' && (action === 'out' || action === 'new'))
      return newPaperTitle(action === 'out')
    if (action === 'new') return 'Yeni ' + single(key)
    if (action === 'edit') return single(key) + ' · Düzenle'
    if (action === 'lines') return 'Satırlar'
    if (action === 'virman') return 'Yeni virman'

    const record = get(key, id)
    if (invoices.includes(key) && record?.ref) {
      const party = label('cariler', record.party) || record.other || record.otherName || record.contact
      return party ? record.ref + ' - ' + party : record.ref
    }
    return record?.name || record?.ref || title(key)
  }

  return (
    <Breadcrumbs items={[{ label: title(back), href: menuHref(back) }, { label: currentLabel() }]} />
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
    { label: 'Şirketleri yönet', icon: 'settings', href: '/businesses', divider: true },
    { label: 'Yeni şirket', icon: 'plus', href: '/businesses/new' },
  ]
  const profile: MenuItem[] = [
    { label: 'Şirketler', icon: 'building-2', href: '/businesses' },
    { label: 'Kullanıcılar', icon: 'users', href: '/users' },
    { label: 'Destek', icon: 'circle-help', href: '/help' },
    { label: 'Modüller', icon: 'sliders-horizontal', href: '/modules' },
    {
      label: 'Şirket bilgileri',
      icon: 'building-2',
      href: '/settings/business-details-form',
      divider: true,
    },
    { label: 'İşlem geçmişi', icon: 'history', href: '/history' },
    { label: 'E-posta taslakları', icon: 'mail', href: '/emails' },
    { label: 'Son işlemi geri al', icon: 'undo-2', action: undo },
    { label: 'Yedek indir', icon: 'download', action: backup, divider: true },
    { label: 'Yedekten şirket ekle', icon: 'upload', href: '/businesses/import' },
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
  const list = [
    'summary-view',
    ...orderedModules(company).filter((k) => company.visible.includes(k) || k === selected),
  ]
  const { loose, groups } = menuSections(list, menuGrouping(company))
  function link(k: string): SidebarItem {
    const { name, icon } = menuItems.get(k)!
    return {
      href: menuHref(k),
      label: name,
      icon: icon as SidebarItem['icon'],
      count: demoTables.includes(k) ? num(rows(k).length, 0) : undefined,
    }
  }
  return {
    label: 'Ana menü',
    activeHref: menuHref(selected),
    items: loose.map(link),
    groups: groups.map(({ title, modules }) => ({ title, items: modules.map(link) })),
    footer: {
      label: temporary ? 'Geçici demo' : 'Yerel demo',
      action: (
        <Button variant="plain" onClick={reset}>
          Sıfırla
        </Button>
      ),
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
