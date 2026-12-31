import { Input } from './fields.js'
import type { ControlSize } from './primitives.js'

type Range = { from: string; to: string }
export function DateRange({
  value,
  onChange,
  size,
  required = false,
  labels = ['Başlangıç', 'Bitiş'],
}: {
  value: Range
  onChange: (value: Range) => void
  size?: ControlSize
  required?: boolean
  labels?: [string, string]
}) {
  const invalid = !!value.to && value.from > value.to
  return (
    <>
      <Input
        type="date"
        size={size}
        name="from"
        label={labels[0]}
        value={value.from}
        onChange={(e) => onChange({ ...value, from: e.target.value })}
      />
      <Input
        type="date"
        size={size}
        name="to"
        label={labels[1]}
        value={value.to}
        min={value.from}
        required={required}
        onChange={(e) => onChange({ ...value, to: e.target.value })}
        error={invalid ? 'Bitiş başlangıçtan önce olamaz.' : undefined}
      />
    </>
  )
}
