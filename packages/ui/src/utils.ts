export { parseDecimalDraft, formatDecimal } from './decimal.js'
export { datePeriodRange } from './datePeriods.js'
export { parseDecimal } from './financialValues.js'

export function download(name: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
export function csvText(grid: unknown[][]) {
  const safe = (value: unknown) => {
    let s = String(value ?? '')
    if (typeof value === 'string' && /^[\s]*[=+@-]/.test(s)) s = "'" + s
    return '"' + s.replaceAll('"', '""') + '"'
  }
  return '\uFEFF' + grid.map((r) => r.map(safe).join(';')).join('\r\n')
}
export function csv(name: string, grid: unknown[][]) {
  download(name + '.csv', csvText(grid), 'text/csv;charset=utf-8')
}

export const norm = (s: unknown) =>
  String(s ?? '')
    .toLocaleLowerCase('tr')
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
