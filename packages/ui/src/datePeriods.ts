export type DatePeriod = 'all' | 'today' | 'last7' | 'last30' | 'week' | 'month'

export function datePeriodRange(period: DatePeriod, today = new Date()): { from: string; to: string } {
  const day = today.getDate()
  const month = today.getMonth()
  // Start from local calendar fields; normalize day/month overflow without DST or timezone shifts.
  function iso(dayOfMonth: number, monthIndex = month) {
    const date = new Date(0)
    date.setUTCFullYear(today.getFullYear(), monthIndex, dayOfMonth)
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
      const monday = day - ((today.getDay() + 6) % 7)
      return { from: iso(monday), to: iso(monday + 6) }
    }
    case 'month':
      return { from: iso(1), to: iso(0, month + 1) }
  }
}
