import { useLayoutEffect, useState } from 'react'
import { datePeriodRange, type DatePeriod } from '../datePeriods.js'
import { useDefter } from '../provider.js'
import { dateText } from '../financialValues.js'
import { Grid } from '../layouts/Layout.js'
import { DateRange } from './DateRange.js'
import { Icon } from './Icon.js'
import { FormDialog } from './operations.js'
import { Dropdown } from './overlays.js'
import type { ControlSize } from './primitives.js'

const periods: Record<DatePeriod, string> = {
  all: 'Tüm zamanlar',
  today: 'Bugün',
  last7: 'Son 7 gün',
  last30: 'Son 30 gün',
  week: 'Bu hafta',
  month: 'Bu ay',
  quarter: 'Bu çeyrek',
  year: 'Bu yıl',
}

export interface DateRangeSelection {
  from: string
  to: string
  period?: DatePeriod
}

function rangeText(from: string, to: string, locale: string) {
  if (/^en(?:-|$)/i.test(locale)) {
    const formatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeZone: 'UTC' })
    const show = (iso: string) => {
      const date = new Date(iso + 'T00:00:00Z')
      return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === iso
        ? formatter.format(date)
        : iso
    }
    if (!from) return '≤ ' + show(to)
    if (!to) return '≥ ' + show(from)
    return from === to ? show(from) : show(from) + ' – ' + show(to)
  }
  if (!from) return '≤ ' + dateText(to)
  if (!to) return '≥ ' + dateText(from)
  return from === to ? dateText(from) : dateText(from) + ' – ' + dateText(to)
}

export function DateRangePicker({
  label: explicitLabel,
  shortcuts = ['all', 'today', 'last7', 'last30', 'week', 'month'],
  labels,
  getToday,
  value: { from, to, period },
  onChange,
  size = 'default',
}: {
  label?: string
  shortcuts?: readonly DatePeriod[]
  labels?: [string, string]
  getToday?: () => string
  value: DateRangeSelection
  onChange: (value: DateRangeSelection) => void
  size?: ControlSize
}) {
  const { locale, t } = useDefter()
  const label = explicitLabel ?? t('date.label', 'Tarih')
  const captionFor = (key: DatePeriod) => t('date.' + key, periods[key])
  const [draft, setDraft] = useState<{ from: string; to: string } | null>(null)
  const active = !!(from || to)
  const selected = active ? period : 'all'
  const caption = selected ? captionFor(selected) : rangeText(from, to, locale)
  // Re-resolve saved shortcuts before paint, at minute boundaries and on return from sleep.
  // A custom range (including an open draft) is never shifted with the calendar.
  useLayoutEffect(() => {
    if (!period || period === 'all') return
    const refresh = () => {
      const range = datePeriodRange(period, getToday?.())
      if (range.from !== from || range.to !== to) onChange({ ...range, period })
    }
    let timer: number
    function tick() {
      refresh()
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000))
    }
    tick()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [from, to, period, getToday, onChange])
  return (
    <>
      <Dropdown
        label={active ? label + ': ' + caption : label}
        className={`btn ${size}${active ? ' has-filter' : ''}`}
        items={[
          ...shortcuts.map((key) => ({
            label: captionFor(key),
            checked: selected === key,
            action: () => onChange({ ...datePeriodRange(key, getToday?.()), period: key }),
          })),
          {
            label: t('date.custom', 'Özel aralık') + '…',
            divider: true,
            checked: !selected,
            action: () => setDraft({ from, to }),
          },
        ]}
      >
        <Icon name="calendar-days" size="small" />
        <span className="date-caption">
          {active && <span>{label}: </span>}
          {active ? caption : label}
        </span>
        <Icon name="chevron-down" size={12} />
      </Dropdown>
      {draft && (
        <FormDialog
          open
          title={label + ' · ' + t('date.custom', 'Özel aralık')}
          submitLabel={t('common.apply', 'Uygula')}
          onClose={() => setDraft(null)}
          onSubmit={() => {
            onChange({ ...draft, period: undefined })
            setDraft(null)
          }}
        >
          <Grid variant="fields">
            <DateRange labels={labels} size={size} value={draft} onChange={setDraft} />
          </Grid>
        </FormDialog>
      )}
    </>
  )
}
