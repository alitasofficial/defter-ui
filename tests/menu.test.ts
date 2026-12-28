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
import { navItems, standard } from '../src/domain/navigation'
import { backupText, fresh, restore } from '../src/domain/storage'

it('varsayılan gruplar menü sırasını ve tüm modülleri korur', () => {
  const ids = navItems.map(([key]) => key).filter((key) => !['summary-view', 'tabs-form'].includes(key))
  expect([...moduleIds].sort()).toEqual(ids.sort())
  for (const [, , icon] of navItems) expect(iconNames).toContain(icon)
  const company = fresh('Örnek', false)
  const config = menuGrouping(company)
  expect(config.enabled).toBe(true)
  expect(validGrouping(config)).toBe(true)
  const { loose, groups } = menuSections(company.visible.slice(0, -1), config)
  expect(loose).toEqual(['summary-view'])
  expect([...loose, ...groups.flatMap((group) => group.modules), 'tabs-form']).toEqual(standard)
})

it('önceden özelleştirilmiş sıra gruplandırma açılana kadar aynen kalır', () => {
  const company = fresh('Eski düzen', false)
  company.visible = ['summary-view', 'payments', 'cariler', 'receipts', 'tabs-form']
  const saved = restore(backupText(company), 1)
  expect(menuGrouping(saved).enabled).toBe(false)
  saved.menuOrder = ['payments', 'cariler', 'receipts']
  const flat = menuGrouping(saved)
  expect(menuSections(saved.menuOrder, flat)).toEqual({ loose: saved.menuOrder, groups: [] })
  const grouped = menuSections(saved.menuOrder, { ...flat, enabled: true })
  expect(grouped.groups[0].modules).toEqual(['payments', 'receipts'])
  expect(saved.menuOrder).toEqual(['payments', 'cariler', 'receipts'])
})

it('toplu ve tekli taşıma bir modülü yalnız bir gruba atar, yedek geri yüklenir', () => {
  const company = fresh('Örnek', false)
  const newGroup = { id: 'new', title: 'Günlük', modules: ['cariler', 'payments'] }
  let groups = saveMenuGroup(defaultGroups, newGroup)
  expect(groups.filter((g) => g.modules.includes('payments'))).toEqual([newGroup])
  groups = assignGroup(groups, 'receipts', newGroup.id)
  groups = assignGroup(groups, 'cariler', '')
  const config = { enabled: true, groups }
  const visible = ['summary-view', 'cariler', 'payments', 'receipts']
  const sections = menuSections(visible, config)
  expect(sections.loose).toEqual(['summary-view', 'cariler'])
  expect(sections.groups.at(-1)?.modules).toEqual(['payments', 'receipts'])
  expect(menuSections(['receipts'], config).groups.at(-1)?.modules).toEqual(['receipts'])
  expect(defaultGroups[0].modules).toContain('payments')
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
    { id: 'other', title: 'Özel', modules: ['tabs-form'] },
    { id: 'other', title: 'Özel', modules: ['missing'] },
  ]) {
    company.menuGrouping = { enabled: true, groups: [base, bad] }
    expect(() => restore(backupText(company), 1)).toThrow()
  }
})
