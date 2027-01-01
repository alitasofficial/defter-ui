import { decimalNumber, isEnglishLocale, parseDecimalDraft } from './decimal.js'

// Keep the existing numeric contract. Exact values belong to parseDecimalDraft.
export function parseDecimal(text: string, precision = 2, locale = 'tr-TR'): number {
  return decimalNumber(parseDecimalDraft(text, { precision, locale })) ?? NaN
}

// Gregorian calendar validation without local-time or daylight-saving conversions.
export function parseDateInput(text: string, locale = 'tr-TR') {
  const value = text.trim()
  const en = isEnglishLocale(locale)
  const local =
    /^(\d{2})([./-]?)(\d{2})\2(\d{2}|\d{4})$/.exec(value) ??
    (en ? /^(\d{1,2})([./-])(\d{1,2})\2(\d{2}|\d{4})$/.exec(value) : null)
  let iso = value
  if (local) {
    const year = (local[4].length === 2 ? '20' : '') + local[4]
    const month = local[en ? 1 : 3].padStart(2, '0')
    const day = local[en ? 3 : 1].padStart(2, '0')
    iso = year + '-' + month + '-' + day
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return null
  const date = new Date(iso + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null
}

export function dateText(iso: string, locale = 'tr-TR') {
  if (!iso || !isEnglishLocale(locale)) return iso.split('-').reverse().join('.')
  const [year, month, day] = iso.split('-')
  return [month, day, year].join('/')
}
