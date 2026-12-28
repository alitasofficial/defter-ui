import catalogData from './catalog.json' with { type: 'json' }
import modules from './modules.json' with { type: 'json' }
import headings from './titles.json' with { type: 'json' }
import aliasesData from './aliases.json' with { type: 'json' }
import navItems from './navItems.json' with { type: 'json' }
import reportGroups from './reportGroups.json' with { type: 'json' }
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
  const [address, query = ''] = path.replace(/^\/?#?\/?/, '').split(/\?(.*)/, 2)
  const raw = address
    .replace(/\/+$/, '')
    .replace(/^(?:reports|settings)\//, '')
    .replace(/^modules$/, 'tabs-form')
    .replace(/^period$/, 'summary-view/period')
  const first = raw.split('/')[0]
  const route = Object.hasOwn(aliases, first) ? aliases[first] + raw.slice(first.length) : raw
  const [key = 'summary-view', action = '', id = ''] = (route || 'summary-view').split('/')
  return { key, action, id, query: new URLSearchParams(query), path }
}
export type Route = ReturnType<typeof parseRoute>

export const demoReports = new Set(Object.values(reportGroups).flat())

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

const standalone = new Set([
  'businesses',
  'users',
  'emails',
  'history',
  'help',
  'user-permissions',
  'user-permissions-form',
  'transactions',
])

export function isSetting(key: string) {
  return (
    !standard.includes(key) &&
    !standalone.has(key) &&
    !demoReports.has(key) &&
    !Object.hasOwn(aliases, key) &&
    isDemoPage(key)
  )
}

// Persisted shortcuts and backups keep their original keys. Only the URL is public.
export function demoUrl(path: string) {
  const { key, action, id, query } = parseRoute(path)
  if (!isDemoPage(key)) return '/'
  const base =
    key === 'summary-view'
      ? ''
      : key === 'tabs-form'
        ? 'modules'
        : demoReports.has(key)
          ? 'reports/' + key
          : isSetting(key)
            ? 'settings/' + key
            : key
  const parts = [base, action, id].filter(Boolean).join('/')
  return '/' + parts + (query.size ? '?' + query : '')
}

export function isDemoPath(path: string) {
  return isDemoPage(parseRoute(path).key)
}
