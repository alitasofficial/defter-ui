import { seedTables } from './seed'
import { standard, navItems, tableKeys } from './navigation'
import { moduleIds, validGrouping } from './menu'
import { uid, validDate } from './values'
import * as trade from './trade'
import * as timber from './timber'
import * as inventory from './inventory'
import * as papers from './papers'
import * as moves from './moves'
import type { Company, Database, Tables } from './types'

export const storageKey = 'yalcinlar-demo-2541-v1'

export function fresh(name = 'YALÇINLAR', fill = true): Company {
  const tables: Tables = fill ? (seedTables(name) as unknown as Tables) : {}
  for (const k of tableKeys) tables[k] ??= []
  tables['tax-codes'] ??= [0, 1, 10, 20].map((rate) => ({ id: uid(), name: 'KDV %' + rate, rate }))
  tables['custom-inventory-locations'] ??= ['Merkez Depo', 'Şube Depo'].map((name) => ({
    id: uid(),
    name,
  }))
  return {
    id: uid(),
    name,
    tables,
    users: [
      { id: uid(), name: 'alitas', role: 'Yönetici' },
      { id: uid(), name: 'demo', role: 'Görüntüleyici' },
    ],
    visible: [...standard],
    history: [],
    settings: {},
    preferences: {},
    filters: {},
    saved: [],
    outbox: [],
  }
}

const invalid = 'Dosya bu demoya ait geçerli bir yedek değil.'
function decode(text: string) {
  return JSON.parse(text, (k, v) => {
    if (['__proto__', 'constructor', 'prototype'].includes(k)) throw Error(invalid)
    return v
  })
}
const object = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
const savedModuleIds = navItems.map(([key]) => key).filter((key) => key !== 'summary-view')

// Older menus included all tables, with Modüller outside the scrollable list.
// Narrow only the navigation preferences, keeping ledger entries and related records intact.
function migrateMenu(c: Company) {
  const ordered = (keys: string[]) => [
    ...new Set([...keys.filter((k) => moduleIds.includes(k)), 'tabs-form']),
  ]
  c.visible = ['summary-view', ...ordered(c.visible)]
  const legacy = !c.menuOrder?.includes('tabs-form')
  if (c.menuOrder) c.menuOrder = ordered(c.menuOrder)
  if (!c.menuGrouping) return
  const groups = c.menuGrouping.groups
  if (legacy && !groups.some((g) => g.modules.includes('tabs-form'))) {
    const management =
      groups.find((g) => g.modules.includes('settings')) ??
      groups.find((g) => g.modules.includes('reports'))
    management?.modules.push('tabs-form')
  }
  c.menuGrouping.groups = groups.flatMap((group) => {
    const modules = group.modules.filter((k) => moduleIds.includes(k))
    return !modules.length && group.modules.length ? [] : [{ ...group, modules }]
  })
}

function verify(c: Company) {
  if (
    !object(c) ||
    !c.name?.trim() ||
    !object(c.tables) ||
    !c.users?.length ||
    ![c.users, c.history, c.outbox, c.visible].every(Array.isArray) ||
    !c.users.every((u) => u && typeof u.name === 'string') ||
    !c.visible.every((k) => navItems.some((n) => n[0] === k)) ||
    (c.menuOrder !== undefined &&
      (!Array.isArray(c.menuOrder) ||
        !c.menuOrder.every((key) => navItems.some(([id]) => id === key)))) ||
    (c.menuGrouping !== undefined && !validGrouping(c.menuGrouping, savedModuleIds)) ||
    ![c.filters, c.settings, c.preferences].every(object)
  )
    throw Error(invalid)
  for (const k of tableKeys.slice(36)) {
    if (c.tables[k] == null) {
      c.tables[k] = []
      if (!moduleIds.includes(k)) continue
      for (const list of [c.visible, c.menuOrder]) {
        if (!list || list.includes(k)) continue
        const next = moduleIds.slice(moduleIds.indexOf(k) + 1).find((id) => list.includes(id))
        list.splice(next ? list.indexOf(next) : list.length, 0, k)
      }
    }
  }
  migrateMenu(c)
  if (!tableKeys.every((k) => Array.isArray(c.tables[k]))) throw Error(invalid)
  for (const [key, items] of Object.entries(c.tables)) {
    if (!/^[a-z0-9-]+$/.test(key) || !Array.isArray(items)) throw Error(invalid)
    const seen = new Set()
    for (const x of items) {
      if (
        !x ||
        typeof x.id !== 'string' ||
        !/^[a-zA-Z0-9_-]+$/.test(x.id) ||
        seen.has(x.id) ||
        [x.date, x.due].some((d) => d && !validDate(d)) ||
        (x.lines && (!Array.isArray(x.lines) || x.lines.some((l) => !object(l)))) ||
        [x.ref, x.name, x.code, x.description].some((v) => v != null && typeof v !== 'string')
      )
        throw Error(invalid)
      seen.add(x.id)
    }
  }
  if (
    !timber.valid(c.tables) ||
    !trade.valid(c.tables) ||
    !inventory.valid(c.tables) ||
    !papers.validBackup(c.tables) ||
    !moves.validBackup(c.tables)
  )
    throw Error(invalid)
}
export function restore(text: string, count: number) {
  try {
    const data = decode(text)
    if (data.type !== 'yerel-demo-v1') throw Error(invalid)
    const c: Company = data.company
    verify(c)
    return { ...c, id: uid(), name: c.name + ' · Yedek ' + count }
  } catch {
    throw Error(invalid)
  }
}
export function backupText(company: Company) {
  return JSON.stringify({ type: 'yerel-demo-v1', company }, null, 2)
}

export function readDatabase(): { database: Database; temporary: boolean } {
  let temporary = false
  try {
    const text = localStorage.getItem(storageKey)
    if (text) {
      const database: Database = decode(text)
      if (database.version !== 1 || !database.companies?.length) throw Error(invalid)
      for (const c of database.companies) verify(c)
      if (!database.companies.some((c) => c.id === database.active))
        database.active = database.companies[0].id
      return { database, temporary }
    }
  } catch {
    // Preserve unreadable storage. Do not overwrite it with a fresh example.
    temporary = true
  }
  const company = fresh()
  return {
    database: { version: 1, active: company.id, companies: [company] },
    temporary,
  }
}
