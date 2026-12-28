import { navItems } from './navigation'
import type { Company, MenuGroup, MenuGrouping } from './types'
import { norm } from './values'

export const menuItems = new Map(navItems.map(([key, name, icon]) => [key, { name, icon }]))

// The original module order, including modules that start out hidden.
export const defaultGroups: MenuGroup[] = [
  {
    id: 'finance',
    title: 'Finans',
    modules: [
      'bank-and-cash-accounts',
      'receipts',
      'payments',
      'inter-account-transfers',
      'papers',
      'bank-reconciliations',
      'expense-claims',
    ],
  },
  { id: 'contacts', title: 'Cari hesaplar', modules: ['cariler', 'contact-moves'] },
  {
    id: 'sales',
    title: 'Satış',
    modules: [
      'sales-quotes',
      'sales-orders',
      'sales-invoices',
      'credit-notes',
      'late-payment-fees',
      'delivery-notes',
      'billable-time',
      'withholding-tax-receipts',
    ],
  },
  {
    id: 'purchases',
    title: 'Satın alma',
    modules: [
      'purchase-quotes',
      'purchase-orders',
      'purchase-invoices',
      'debit-notes',
      'goods-receipts',
    ],
  },
  {
    id: 'books',
    title: 'Envanter ve muhasebe',
    modules: [
      'inventory-items',
      'inventory-transfers',
      'inventory-write-offs',
      'production-orders',
      'projects',
      'employees',
      'payslips',
      'investments',
      'fixed-assets',
      'depreciation-entries',
      'intangible-assets',
      'amortization-entries',
      'capital-accounts',
      'special-accounts',
      'journal-entries',
      'folders',
    ],
  },
  { id: 'operations', title: 'Operasyonlar', modules: ['timber', 'vehicles', 'shipments', 'expenses'] },
  {
    id: 'movements',
    title: 'Hareketler ve stok',
    modules: ['party-movements', 'account-movements', 'stock-counts', 'stock-adjustments'],
  },
  { id: 'management', title: 'Yönetim', modules: ['reports', 'settings'] },
]
export const moduleIds = defaultGroups.flatMap((group) => group.modules)

export function menuGrouping(company: Company): MenuGrouping {
  if (company.menuGrouping) return company.menuGrouping
  // Never regroup an older company's custom menu without the user's choice.
  const visible = company.visible.filter((key) => moduleIds.includes(key))
  const enabled =
    !company.menuOrder && moduleIds.filter((key) => visible.includes(key)).join() === visible.join()
  return { enabled, groups: defaultGroups }
}

export function menuSections(keys: string[], grouping: MenuGrouping) {
  if (!grouping.enabled) return { loose: keys, groups: [] }
  // Membership never overrides the company's chosen order within a group.
  const assigned = new Set(grouping.groups.flatMap((group) => group.modules))
  const groups = grouping.groups.map((group) => ({
    ...group,
    modules: keys.filter((key) => group.modules.includes(key)),
  }))
  return { loose: keys.filter((key) => !assigned.has(key)), groups }
}

export function saveMenuGroup(groups: MenuGroup[], edited: MenuGroup) {
  const next = groups.map((group) =>
    group.id === edited.id
      ? edited
      : { ...group, modules: group.modules.filter((key) => !edited.modules.includes(key)) },
  )
  if (!next.some((group) => group.id === edited.id)) next.push(edited)
  return next
}

export function assignGroup(groups: MenuGroup[], key: string, id: string) {
  return groups.map((group) => {
    const modules = new Set(group.modules)
    if (group.id === id) modules.add(key)
    else modules.delete(key)
    return { ...group, modules: [...modules] }
  })
}

export function validGrouping(grouping: MenuGrouping) {
  if (typeof grouping?.enabled !== 'boolean' || !Array.isArray(grouping.groups)) return false
  const ids = new Set<string>()
  const titles = new Set(['grupsuz'])
  const available = new Set(moduleIds)
  for (const group of grouping.groups) {
    if (
      typeof group?.id !== 'string' ||
      !/^[a-z0-9-]+$/.test(group.id) ||
      ids.has(group.id) ||
      typeof group.title !== 'string' ||
      !group.title.trim() ||
      titles.has(norm(group.title)) ||
      !Array.isArray(group.modules) ||
      !group.modules.every((key) => available.delete(key))
    )
      return false
    ids.add(group.id)
    titles.add(norm(group.title))
  }
  return true
}
