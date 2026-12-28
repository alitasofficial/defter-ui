import { expect, it } from 'vitest'
import { iconNames } from '../src/components'
import {
  assignGroup,
  defaultGroups,
  menuGrouping,
  menuSections,
  moduleIds,
  saveMenuGroup,
  validGrouping,
} from '../src/domain/menu'
import { demoTables, navItems, standard, isDemoPath } from '../src/domain/navigation'
import { backupText, fresh, restore } from '../src/domain/storage'

it('varsayılan gruplar menü sırasını ve tüm modülleri korur', () => {
  expect(standard).toEqual([
    'summary-view',
    'bank-and-cash-accounts',
    'receipts',
    'papers',
    'cariler',
    'contact-moves',
    'sales-invoices',
    'inventory-items',
    'journal-entries',
    'reports',
    'settings',
    'tabs-form',
  ])
  expect(moduleIds).toEqual(standard.slice(1))
  expect(demoTables).toEqual(standard.slice(1, 9))
  for (const [, , icon] of navItems) expect(iconNames).toContain(icon)
  const company = fresh('Örnek', false)
  const config = menuGrouping(company)
  expect(config.enabled).toBe(true)
  expect(validGrouping(config)).toBe(true)
  const { loose, groups } = menuSections(company.visible, config)
  expect(loose).toEqual(['summary-view'])
  expect([...loose, ...groups.flatMap((group) => group.modules)]).toEqual(standard)
})

it('önceden özelleştirilmiş sıra gruplandırma açılana kadar aynen kalır', () => {
  const company = fresh('Eski düzen', false)
  company.visible = ['summary-view', 'papers', 'cariler', 'receipts', 'tabs-form']
  const saved = restore(backupText(company), 1)
  expect(menuGrouping(saved).enabled).toBe(false)
  saved.menuOrder = ['papers', 'cariler', 'receipts']
  const flat = menuGrouping(saved)
  expect(menuSections(saved.menuOrder, flat)).toEqual({ loose: saved.menuOrder, groups: [] })
  const grouped = menuSections(saved.menuOrder, { ...flat, enabled: true })
  expect(grouped.groups[0].modules).toEqual(['papers', 'receipts'])
  expect(saved.menuOrder).toEqual(['papers', 'cariler', 'receipts'])
})

it('toplu ve tekli taşıma bir modülü yalnız bir gruba atar, yedek geri yüklenir', () => {
  const company = fresh('Örnek', false)
  const newGroup = { id: 'new', title: 'Günlük', modules: ['cariler', 'papers'] }
  let groups = saveMenuGroup(defaultGroups, newGroup)
  expect(groups.filter((g) => g.modules.includes('papers'))).toEqual([newGroup])
  groups = assignGroup(groups, 'receipts', newGroup.id)
  groups = assignGroup(groups, 'cariler', '')
  const config = { enabled: true, groups }
  const visible = ['summary-view', 'cariler', 'papers', 'receipts']
  const sections = menuSections(visible, config)
  expect(sections.loose).toEqual(['summary-view', 'cariler'])
  expect(sections.groups.at(-1)?.modules).toEqual(['papers', 'receipts'])
  expect(menuSections(['receipts'], config).groups.at(-1)?.modules).toEqual(['receipts'])
  expect(defaultGroups[0].modules).toContain('papers')
  company.menuGrouping = config
  expect(restore(backupText(company), 1).menuGrouping).toEqual(config)
})

it('yedekten hatalı veya tekrarlanan grup ve sabit modül alınamaz', () => {
  const company = fresh('Örnek', false)
  const base = { id: 'group', title: 'İşler', modules: ['receipts'] }
  for (const bad of [
    { id: 'group', title: 'Başka', modules: [] },
    { id: 'other', title: '  İŞLER ', modules: [] },
    { id: 'other', title: ' ', modules: [] },
    { id: 'other', title: 'Özel', modules: ['receipts'] },
    { id: 'other', title: 'Özel', modules: ['summary-view'] },
    { id: 'other', title: 'Özel', modules: ['missing'] },
  ]) {
    company.menuGrouping = { enabled: true, groups: [base, bad] }
    expect(() => restore(backupText(company), 1)).toThrow()
  }
})

it('eski yedekte yalnız menüyü daraltır, özel sıralamayı ve kayıtları korur', () => {
  const company = fresh('Önceki sürüm')
  company.visible = [
    'summary-view',
    'payments',
    'cariler',
    'stock-counts',
    'receipts',
    'settings',
    'tabs-form',
  ]
  company.menuOrder = ['payments', 'cariler', 'stock-counts', 'receipts', 'settings']
  company.menuGrouping = {
    enabled: true,
    groups: [
      { id: 'daily', title: 'Günlük', modules: ['receipts', 'payments', 'cariler'] },
      { id: 'stock', title: 'Sayım', modules: ['stock-counts'] },
      { id: 'custom', title: 'Kendi grubum', modules: [] },
      { id: 'other', title: 'Diğer', modules: ['settings'] },
    ],
  }
  const saved = restore(backupText(company), 1)
  expect(saved.visible).toEqual(['summary-view', 'cariler', 'receipts', 'settings', 'tabs-form'])
  expect(saved.menuOrder).toEqual(saved.visible.slice(1))
  expect(saved.menuGrouping?.groups).toEqual([
    { id: 'daily', title: 'Günlük', modules: ['receipts', 'cariler'] },
    { id: 'custom', title: 'Kendi grubum', modules: [] },
    { id: 'other', title: 'Diğer', modules: ['settings', 'tabs-form'] },
  ])
  expect(saved.tables).toEqual(company.tables)
  expect(restore(backupText(saved), 2).menuGrouping).toEqual(saved.menuGrouping)
})

it('eski form adresleri, raporlar ve kısayollar aynı modül kapsamını izler', () => {
  for (const path of [
    'cariler/view/cr001',
    'customer-form',
    'sales-invoice-lines',
    'receipt-form',
    'papers/out',
    'recurring-receipt-form',
    'balance-sheet-form',
    'businesses',
    'web-services',
  ])
    expect(isDemoPath(path), path).toBe(true)
  for (const path of [
    'payments',
    'sales-order-form',
    'stock-counts/new',
    'packing-list/view/old',
    'recurring-purchase-order-form',
    'timber-sellers',
    '#purchase-invoice-lines',
  ])
    expect(isDemoPath(path), path).toBe(false)
})
