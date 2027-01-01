import type { IconName } from '@defter/ui'
import { menuGroups } from '../domain/modules.json'
import navItems from '../domain/navItems.json'
import { showcaseUrl } from '../site'

export const featuredScreens = [
  { title: 'Yeni Satış Faturası', icon: 'file-text', href: showcaseUrl('/sales-invoices/new') },
  { title: 'Yeni Tahsilat', icon: 'arrow-down-to-line', href: showcaseUrl('/receipts/new') },
  { title: 'Yeni Cari', icon: 'users', href: showcaseUrl('/cariler/new') },
] as const

// Use the same list, ordering, labels and icons as the original demo. Import
// menu metadata only, not the company database, balances or transaction code.
const modules = ['summary-view', ...menuGroups.flatMap((group) => group.modules)]
export const screens = modules.map((key) => {
  const item = navItems.find(([id]) => id === key)
  if (!item) throw new Error('Eksik menü kaydı: ' + key)
  const [, title, icon] = item
  const path = key === 'summary-view' ? '/' : key === 'tabs-form' ? '/modules' : '/' + key
  return { title, icon: icon as IconName, href: showcaseUrl(path) }
})
