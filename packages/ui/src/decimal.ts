export type NegativeDisplay = 'minus' | 'parentheses'

export type DecimalOptions = {
  locale?: string
  /** Maximum number of fractional digits, including trailing zeros. */
  precision?: number
  /** String limits are normalized decimals, never localized drafts. */
  min?: number | string
  max?: number | string
  allowNegative?: boolean
  negativeDisplay?: NegativeDisplay
}

export type DecimalDraft = { text: string } & (
  | { status: 'valid'; normalized: string }
  | { status: 'empty' | 'incomplete' | 'tooManyDecimals'; normalized: null }
  | {
      status: 'invalid'
      normalized: null
      reason: 'syntax' | 'negative' | 'min' | 'max' | 'configuration'
    }
)

export type DecimalFormatOptions = {
  locale?: string
  /** Pads the fraction but never truncates or rounds longer values. */
  minimumFractionDigits?: number
  useGrouping?: boolean
  negativeDisplay?: NegativeDisplay
  currency?: string
  currencyDisplay?: 'code' | 'symbol'
}

export function isEnglishLocale(locale = 'tr-TR') {
  return /^en(?:-|$)/i.test(locale)
}

function validPrecision(n: number) {
  return Number.isInteger(n) && n >= 0 && n <= 100
}

// Only numeric callers can supply exponential notation. Expand the shortest
// representation of their number, without shifting the decimal using arithmetic.
function plain(value: string | number) {
  if (typeof value === 'string') {
    if (!/^[+-]?\d+(?:\.\d+)?$/.test(value)) return null
    return value.replace(/^\+/, '').replace(/^(-?)0+(?=\d)/, '$1')
  }
  if (!Number.isFinite(value)) return null
  if (Object.is(value, -0)) return '-0'
  const [mantissa, exponent] = String(Math.abs(value)).split('e')
  if (!exponent) return String(value)
  const digits = mantissa.replace('.', '')
  const point = 1 + Number(exponent)
  const sign = value < 0 ? '-' : ''
  return sign + (point <= 0 ? '0.' + '0'.repeat(-point) + digits : digits.padEnd(point, '0'))
}

// Both operands are already normalized. Compare magnitudes in base ten,
// including sub-cent differences beyond Number's representable range.
function compare(a: string, b: string) {
  const [ai, af = ''] = a.replace(/^-/, '').split('.')
  const [bi, bf = ''] = b.replace(/^-/, '').split('.')
  const an = a.startsWith('-') && /[1-9]/.test(a)
  const bn = b.startsWith('-') && /[1-9]/.test(b)
  if (an !== bn) return an ? -1 : 1
  const left = ai + af.padEnd(bf.length, '0')
  const right = bi + bf.padEnd(af.length, '0')
  const order = ai.length - bi.length || (left === right ? 0 : left < right ? -1 : 1)
  return an ? -order : order
}

/** Keep the draft intact. Only a valid draft has a lossless, locale-independent value. */
export function parseDecimalDraft(text: string, options: DecimalOptions = {}): DecimalDraft {
  const { precision = 2, locale, min, max, allowNegative = true, negativeDisplay } = options
  const invalid = (reason: Extract<DecimalDraft, { status: 'invalid' }>['reason']): DecimalDraft => ({
    text,
    status: 'invalid',
    reason,
    normalized: null,
  })
  const incomplete = (): DecimalDraft => ({ text, status: 'incomplete', normalized: null })
  const lower = min == null ? null : plain(min)
  const upper = max == null ? null : plain(max)
  if (
    !validPrecision(precision) ||
    (min != null && !lower) ||
    (max != null && !upper) ||
    (lower && upper && compare(lower, upper) > 0)
  )
    return invalid('configuration')

  if (!text) return { text, status: 'empty', normalized: null }
  const raw = text.trim()
  if (!raw) return invalid('syntax')
  const accounting = negativeDisplay === 'parentheses' && raw.startsWith('(')
  const negative = accounting || raw.startsWith('-')
  if (!allowNegative && negative) return invalid('negative')
  const closed = accounting && raw.endsWith(')')
  const body = accounting ? raw.slice(1, closed ? -1 : undefined) : raw.replace(/^[+-]/, '')
  if (!body) return closed ? invalid('syntax') : incomplete()

  const en = isEnglishLocale(locale)
  const [whole, fraction, extra] = body.split(en ? '.' : ',')
  if (extra != null || (fraction != null && !/^\d*$/.test(fraction))) return invalid('syntax')
  const groups = whole.split(en ? ',' : '.')
  if (!/^\d+$/.test(groups[0]) || (groups.length > 1 && groups[0].length > 3)) return invalid('syntax')
  for (let i = 1; i < groups.length; i++) {
    if (/^\d{3}$/.test(groups[i])) continue
    if (!closed && i === groups.length - 1 && fraction == null && /^\d{0,2}$/.test(groups[i]))
      return incomplete()
    return invalid('syntax')
  }
  if (fraction === '') return closed ? invalid('syntax') : incomplete()
  if (fraction && fraction.length > precision)
    return { text, status: 'tooManyDecimals', normalized: null }
  if (accounting && !closed) return incomplete()

  const digits = groups.join('').replace(/^0+(?=\d)/, '')
  const normalized = (negative ? '-' : '') + digits + (fraction ? '.' + fraction : '')
  if (lower && compare(normalized, lower) < 0) return invalid('min')
  if (upper && compare(normalized, upper) > 0) return invalid('max')
  return { text, status: 'valid', normalized }
}

// Compatibility bridge only. The exact text API has no dependency on Number.
export function decimalNumber(draft: DecimalDraft): number | null {
  if (draft.status !== 'valid') return null
  const unsigned = draft.normalized.replace(/^-/, '')
  const value = Number(unsigned)
  const digits = unsigned.split('.')[1]?.length ?? 0
  if (value > Number.MAX_SAFE_INTEGER || value.toFixed(digits) !== unsigned) return null
  return draft.normalized.startsWith('-') ? -value : value
}

// One lookup per known symbol, not one Intl formatter per table cell.
const englishSymbols = new Map<string, string>()

export function currencyUnit(currency: string, display: 'symbol' | 'code' = 'symbol', locale?: string) {
  if (display === 'code') return currency
  if (currency === 'TRY') return '₺'
  if (!isEnglishLocale(locale) || !/^[A-Z]{3}$/.test(currency)) return currency
  const cached = englishSymbols.get(currency)
  if (cached) return cached
  const format = new Intl.NumberFormat('en-US', { style: 'currency', currency })
  const unit = format.formatToParts(0).find((part) => part.type === 'currency')?.value ?? currency
  if (unit !== currency) englishSymbols.set(currency, unit)
  return unit
}

/** A string is a normalized decimal (e.g. "-1234.50"), not a localized draft. */
export function formatDecimal(
  value: string | number | null | undefined,
  options: DecimalFormatOptions = {},
) {
  const {
    locale,
    currency,
    currencyDisplay,
    minimumFractionDigits = currency ? 2 : 0,
    useGrouping = true,
    negativeDisplay,
  } = options
  const decimal = value == null ? null : plain(value)
  if (!decimal || !validPrecision(minimumFractionDigits)) return '—'
  const en = isEnglishLocale(locale)
  const [whole, fraction = ''] = decimal.replace(/^-/, '').split('.')
  let result = whole
  if (useGrouping && whole.length > 3) {
    const first = whole.length % 3 || 3
    const groups = [whole.slice(0, first)]
    for (let i = first; i < whole.length; i += 3) groups.push(whole.slice(i, i + 3))
    result = groups.join(en ? ',' : '.')
  }
  if (fraction || minimumFractionDigits)
    result += (en ? '.' : ',') + fraction.padEnd(minimumFractionDigits, '0')
  if (currency) {
    const unit = currencyUnit(currency, currencyDisplay, locale)
    result = en ? unit + (unit === currency ? ' ' : '') + result : result + ' ' + unit
  }
  if (!decimal.startsWith('-')) return result
  return negativeDisplay === 'parentheses' ? '(' + result + ')' : '-' + result
}
