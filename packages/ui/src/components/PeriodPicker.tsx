import { useMemo } from 'react'
import { datePeriodRange } from '../datePeriods.js'
import { useDefter } from '../provider.js'
import { Select } from './fields.js'
import type { ControlSize } from './primitives.js'

export interface Period {
  id: string
  label: string
  from: string
  to: string
  disabled?: boolean
}
export interface PeriodPickerProps {
  /** Civil calendar year. It is deliberately not derived from the server clock. */
  year?: number
  kinds?: readonly ('month' | 'quarter' | 'year')[]
  periods?: readonly Period[]
  value: string
  onChange: (id: string, period: Period | null) => void
  label?: string
  id?: string
  name?: string
  required?: boolean
  disabled?: boolean
  error?: string
  hint?: string
  size?: ControlSize
  placeholder?: string
}
function isoDay(iso: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(iso)) return false
  const date = new Date(iso + 'T00:00:00Z')
  return !Number.isNaN(+date) && date.toISOString().slice(0, 10) === iso
}
const allKinds = ['month', 'quarter', 'year'] as const
export function PeriodPicker({
  year,
  kinds = allKinds,
  periods = [],
  value,
  onChange,
  label,
  placeholder,
  ...props
}: PeriodPickerProps) {
  const { locale, t } = useDefter()
  const options = useMemo(() => {
    const choices = new Map<string, Period>()
    function add(period: Period) {
      if (!period.id.trim() || choices.has(period.id))
        throw new RangeError('PeriodPicker: dönem kimliği boş veya yinelenmiş: ' + period.id)
      if (!isoDay(period.from) || !isoDay(period.to) || period.from > period.to)
        throw new RangeError('PeriodPicker: geçersiz dönem aralığı: ' + period.id)
      choices.set(period.id, period)
    }
    if (year !== undefined) {
      if (!Number.isInteger(year) || year < 1 || year > 9999)
        throw new RangeError('PeriodPicker: geçersiz yıl')
      const yyyy = String(year).padStart(4, '0')
      const fmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })
      for (const kind of kinds) {
        const step = kind === 'month' ? 1 : kind === 'quarter' ? 3 : 12
        for (let month = 1; month <= 12; month += step) {
          const key = yyyy + '-' + String(month).padStart(2, '0')
          const range = datePeriodRange(kind, key + '-01')
          const quarter = Math.ceil(month / 3)
          const id = kind === 'year' ? yyyy : kind === 'quarter' ? yyyy + '-Q' + quarter : key
          const caption =
            kind === 'year'
              ? yyyy
              : kind === 'quarter'
                ? t('period.quarter', '{year} · {quarter}. çeyrek')
                    .replace('{year}', yyyy)
                    .replace('{quarter}', String(quarter))
                : fmt.format(new Date(range.from + 'T00:00:00Z'))
          add({ id, label: caption, ...range })
        }
      }
    }
    for (const period of periods) add(period)
    return choices
  }, [year, kinds, periods, locale, t])
  function available(id: string) {
    const period = options.get(id)
    return period?.disabled ? undefined : period
  }
  const selected = available(value)
  return (
    <Select
      {...props}
      label={label ?? t('period.label', 'Dönem')}
      options={[
        ['', placeholder ?? t('period.placeholder', 'Dönem seçin')],
        ...Array.from(options.values(), (p) => [p.id, p.label] as const),
      ]}
      disabledOptions={Array.from(options.values())
        .filter((p) => p.disabled)
        .map((p) => p.id)}
      value={selected?.id ?? ''}
      error={
        props.error ??
        (value && !selected ? t('period.missing', 'Seçilen dönem kullanımda değil.') : undefined)
      }
      onChange={(e) => {
        const id = e.currentTarget.value
        const next = available(id)
        if (!id || next) onChange(id, next ?? null)
      }}
    />
  )
}
