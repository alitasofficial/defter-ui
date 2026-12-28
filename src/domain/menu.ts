import { moduleIds, navItems, standard } from './navigation'
import { menuGroups } from './modules.json'
import type { Company, MenuGroup, MenuGrouping } from './types'
import { norm } from './values'

export { moduleIds }
export const defaultGroups: MenuGroup[] = menuGroups
export const menuItems = new Map(
  navItems.filter(([key]) => standard.includes(key)).map(([key, name, icon]) => [key, { name, icon }]),
)

export function orderedModules({ visible, menuOrder: saved = [] }: Company) {
  const enabled = visible.filter((k) => moduleIds.includes(k))
  const partial = [...new Set(saved.filter((k) => moduleIds.includes(k)))]
  const list = partial.filter((k) => enabled.includes(k)).join() === enabled.join() ? partial : enabled
  for (const k of moduleIds)
    if (!list.includes(k)) {
      const next = moduleIds.slice(moduleIds.indexOf(k) + 1).find((n) => list.includes(n))
      list.splice(next ? list.indexOf(next) : list.length, 0, k)
    }
  return list
}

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

export function validGrouping(grouping: MenuGrouping, keys = moduleIds) {
  if (typeof grouping?.enabled !== 'boolean' || !Array.isArray(grouping.groups)) return false
  const ids = new Set<string>()
  const titles = new Set(['grupsuz'])
  const available = new Set(keys)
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
