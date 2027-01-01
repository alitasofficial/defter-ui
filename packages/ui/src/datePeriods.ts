export type DatePeriod = 'all' | 'today' | 'last7' | 'last30' | 'week' | 'month' | 'quarter' | 'year'

export function datePeriodRange(period: DatePeriod, today: Date | string = new Date()) {
  // Use the supplied calendar day as-is, or the browser's local day. Do the math in UTC.
  const base = typeof today === 'string' ? new Date(today + 'T00:00:00Z') : new Date(0)
  if (typeof today !== 'string')
    base.setUTCFullYear(today.getFullYear(), today.getMonth(), today.getDate())
  const day = base.getUTCDate()
  const month = base.getUTCMonth()
  function iso(dayOfMonth: number, monthIndex = month) {
    const date = new Date(base)
    date.setUTCMonth(monthIndex, dayOfMonth)
    return date.toISOString().slice(0, 10)
  }

  switch (period) {
    case 'all':
      return { from: '', to: '' }
    case 'today':
      return { from: iso(day), to: iso(day) }
    case 'last7':
      return { from: iso(day - 6), to: iso(day) }
    case 'last30':
      return { from: iso(day - 29), to: iso(day) }
    case 'week': {
      const monday = day - ((base.getUTCDay() + 6) % 7)
      return { from: iso(monday), to: iso(monday + 6) }
    }
    case 'quarter': {
      const start = month - (month % 3)
      return { from: iso(1, start), to: iso(0, start + 3) }
    }
    case 'year':
      return { from: iso(1, 0), to: iso(0, 12) }
    case 'month':
      return { from: iso(1), to: iso(0, month + 1) }
  }
}
