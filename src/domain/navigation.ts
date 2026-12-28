import catalogData from './catalog.json'
import modules from './modules.json'
import headings from './titles.json'
import aliasesData from './aliases.json'
import navItems from './navItems.json'
import reportGroups from './reportGroups.json'
export { navItems, reportGroups }

export const accountTable = 'bank-and-cash-accounts'
export const itemTable = 'inventory-items'
export const { master, trade, advanced, invoices, tableKeys, reportKeys, directConfig } = modules
// The full table order is part of the backup and accounting schema. Only these pages are in the demo.
export const moduleIds = modules.menuGroups.flatMap((group) => group.modules)
export const standard = ['summary-view', ...moduleIds]
export const demoTables = moduleIds.filter((key) => tableKeys.includes(key))
export const aliases: Record<string, string> = aliasesData
export const titles: Record<string, string> = headings
export const catalog: Record<
  string,
  { name: string; tab: number; links?: Record<string, string>; fields?: string[] }
> = catalogData
export const titlesFor = (source: Record<string, string>, k: string) =>
  Object.hasOwn(source, k) ? source[k] : ''
export const title = (k: string) =>
  titlesFor(titles, k) || catalog[k]?.name?.replace(/ — Düzenle$/, '') || k
export const single = (k: string) => modules.singles[tableKeys.indexOf(k)] || title(k)
export const newPaperTitle = (outgoing: boolean) =>
  outgoing ? 'Yeni verilen çek / senet' : 'Yeni alınan çek / senet'
export const pathFor = (k: string, id: string) => k + '/view/' + id

export function parseRoute(path: string) {
  const [raw, query = ''] = path.replace(/^#?\/?/, '').split('?')
  const first = raw.split('/')[0]
  const route = Object.hasOwn(aliases, first) ? aliases[first] + raw.slice(first.length) : raw
  const [key = 'summary-view', action = '', id = ''] = (route || 'summary-view').split('/')
  return { key, action, id, query: new URLSearchParams(query), path }
}
export type Route = ReturnType<typeof parseRoute>

const demoReports = new Set(Object.values(reportGroups).flat())

// Page aliases (including old form URLs) resolve before checking their parent module.
export function isDemoPage(key: string) {
  if (standard.includes(key)) return true
  if (key.startsWith('recurring-') && key !== 'recurring-transactions')
    return demoTables.includes(parseRoute(key.slice('recurring-'.length)).key)
  const parent = navItems[catalog[key]?.tab]?.[0]
  if (parent === 'reports') return demoReports.has(key)
  if (parent) return standard.includes(parent)
  return (
    catalog[key]?.tab === -1 ||
    Object.hasOwn(modules.previewRoutes, key) ||
    directConfig.includes(key) ||
    key === 'help'
  )
}

export function isDemoPath(path: string) {
  return isDemoPage(parseRoute(path).key)
}
