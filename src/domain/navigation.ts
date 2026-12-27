import catalogData from './catalog.json'
import modules from './modules.json'
import headings from './titles.json'
import aliasesData from './aliases.json'
export { default as navItems } from './navItems.json'
export { default as reportGroups } from './reportGroups.json'

export const accountTable = 'bank-and-cash-accounts'
export const itemTable = 'inventory-items'
export const { master, trade, advanced, invoices, tableKeys, standard, reportKeys, directConfig } =
  modules
export const aliases: Record<string, string> = {
  ...aliasesData,
  components: 'komponentler',
  koponentler: 'komponentler',
}
export const titles: Record<string, string> = { ...headings, komponentler: 'Komponentler' }
export const catalog: Record<
  string,
  { name: string; tab: number; links?: Record<string, string>; fields?: string[] }
> = catalogData
export const titlesFor = (source: Record<string, string>, k: string) =>
  Object.hasOwn(source, k) ? source[k] : ''
export const title = (k: string) =>
  titlesFor(titles, k) || catalog[k]?.name?.replace(/ — Düzenle$/, '') || k
export const single = (k: string) => modules.singles[tableKeys.indexOf(k)] || title(k)
export const pathFor = (k: string, id: string) => k + '/view/' + id
export const modes = { classic: 'Klasik', compact: 'Kompakt', wide: 'Ferah' }

export function parseRoute(path: string) {
  const [raw, query = ''] = path.replace(/^#?\/?/, '').split('?')
  const first = raw.split('/')[0]
  const route = Object.hasOwn(aliases, first) ? aliases[first] + raw.slice(first.length) : raw
  const [key = 'summary-view', action = '', id = ''] = (route || 'summary-view').split('/')
  return { key, action, id, query: new URLSearchParams(query), path }
}
export type Route = ReturnType<typeof parseRoute>
