import { useDefter } from '../provider.js'
import { Input } from './fields.js'
import type { ControlSize } from './primitives.js'

type Range = { from: string; to: string }
export function DateRange({
  value,
  onChange,
  size,
  required = false,
  labels,
  names = ['from', 'to'],
  disabled,
  readOnly,
  min,
  max,
}: {
  value: Range
  onChange: (value: Range) => void
  size?: ControlSize
  required?: boolean | { from?: boolean; to?: boolean }
  labels?: [string, string]
  names?: [string, string]
  disabled?: boolean
  readOnly?: boolean
  min?: string
  max?: string
}) {
  const { t } = useDefter()
  const invalid = !!value.to && value.from > value.to
  return (
    <>
      <Input
        type="date"
        size={size}
        name={names[0]}
        required={typeof required === 'boolean' ? required : required.from}
        disabled={disabled}
        readOnly={readOnly}
        min={min}
        max={max}
        label={labels?.[0] ?? t('date.start', 'Başlangıç')}
        value={value.from}
        onChange={(e) => onChange({ ...value, from: e.target.value })}
      />
      <Input
        type="date"
        size={size}
        name={names[1]}
        disabled={disabled}
        readOnly={readOnly}
        max={max}
        label={labels?.[1] ?? t('date.end', 'Bitiş')}
        value={value.to}
        min={min && min > value.from ? min : value.from || undefined}
        required={typeof required === 'boolean' ? required : required.to}
        onChange={(e) => onChange({ ...value, to: e.target.value })}
        error={invalid ? t('date.order', 'Bitiş başlangıçtan önce olamaz.') : undefined}
      />
    </>
  )
}
