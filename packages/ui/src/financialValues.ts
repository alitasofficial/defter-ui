// A dot always separates thousands; precision must never change what the text means.
export function parseDecimal(text: string, precision = 2): number {
  const s = text.trim()
  if (!Number.isInteger(precision) || precision < 0 || precision > 100) return NaN
  if (!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(s)) return NaN
  const [whole, fraction = ''] = s.replace(/^[+-]/, '').replaceAll('.', '').split(',')
  if (fraction.length > precision) return NaN
  const normalized = whole.replace(/^0+(?=\d)/, '') + (fraction ? '.' + fraction : '')
  const number = Number(normalized)
  // Reject values that can't make the round trip, including very large fractional amounts.
  if (number > Number.MAX_SAFE_INTEGER || number.toFixed(fraction.length) !== normalized) return NaN
  return s.startsWith('-') ? -number : number
}

// Gregorian calendar validation without local-time or daylight-saving conversions.
export function parseDateInput(text: string) {
  const value = text.trim()
  const local = /^(\d{2})([./-]?)(\d{2})\2(\d{2}|\d{4})$/.exec(value)
  const iso = local
    ? (local[4].length === 2 ? '20' : '') + local[4] + '-' + local[3] + '-' + local[1]
    : value
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return null
  const date = new Date(iso + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}

export function dateText(iso: string) {
  return iso.split('-').reverse().join('.')
}
