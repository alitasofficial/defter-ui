import { useCallback, useId, useState, type ComponentProps, type ReactNode } from 'react'
import { dateText, parseDateInput, parseDecimal } from '../financialValues'
import { Field, Input, InputGroup } from './fields'
import { Button, type ControlSize } from './primitives'

type TextProps = Omit<
  ComponentProps<typeof Input>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'size' | 'min' | 'max' | 'step' | 'ref'
> & {
  value: string
  size?: ControlSize
}

// The parent owns the draft, including incomplete values such as "-" and "12,".
function FinancialField({
  id,
  label,
  hint,
  fieldWidth,
  full,
  required,
  error,
  issue,
  unit,
  stretch,
  action,
  onBlur,
  onChange,
  onInvalid,
  ...props
}: ComponentProps<typeof Input> & {
  issue?: string
  unit?: ReactNode
  stretch?: boolean
  action?: ReactNode
}) {
  const uid = useId()
  const fieldId = id || uid
  const [touched, setTouched] = useState(false)
  const problem = error || issue
  const message = error || (touched ? issue : undefined)
  const setValidity = useCallback(
    (node: HTMLInputElement | null) => node?.setCustomValidity(problem || ''),
    [problem],
  )
  const control = (
    <Input
      {...props}
      id={fieldId}
      ref={setValidity}
      required={required}
      onChange={(event) => {
        setTouched(false)
        onChange?.(event)
      }}
      onBlur={(event) => {
        setTouched(true)
        onBlur?.(event)
      }}
      onInvalid={(event) => {
        setTouched(true)
        onInvalid?.(event)
      }}
    />
  )
  return (
    <Field
      id={fieldId}
      label={label}
      fieldWidth={fieldWidth}
      full={full}
      required={required}
      hint={hint}
      error={message}
    >
      {unit != null || stretch ? (
        <InputGroup suffix={unit} stretch={stretch}>
          {control}
        </InputGroup>
      ) : (
        <div className="financial-control">
          {control}
          {action}
        </div>
      )}
    </Field>
  )
}

type DecimalChange = (text: string, value: number | null) => void
type NumericProps = TextProps & {
  precision?: number
  min?: number
  max?: number
  showUnit?: boolean
  stretch?: boolean
} & ({ onChange: DecimalChange } | { readOnly: true; onChange?: DecimalChange })

type DecimalProps = NumericProps & { unit?: ReactNode }

const numberFormat = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 20 })

export function DecimalInput({
  value,
  onChange,
  min,
  max,
  precision = 2,
  unit,
  showUnit = true,
  className = '',
  ...props
}: DecimalProps) {
  function read(text: string) {
    const n = parseDecimal(text, precision)
    if (!Number.isFinite(n))
      return {
        value: null,
        issue: text
          ? precision
            ? 'Virgülden sonra en çok ' + precision + ' basamakla geçerli bir sayı girin.'
            : 'Geçerli bir tam sayı girin.'
          : undefined,
      }
    if (min != null && n < min)
      return { value: null, issue: 'En az ' + numberFormat.format(min) + ' girin.' }
    if (max != null && n > max)
      return { value: null, issue: 'En çok ' + numberFormat.format(max) + ' girin.' }
    return { value: n }
  }
  return (
    <FinancialField
      {...props}
      inputMode="decimal"
      className={'right ' + className}
      value={value}
      unit={showUnit ? unit : undefined}
      issue={props.readOnly ? undefined : read(value).issue}
      onChange={(e) => onChange?.(e.target.value, read(e.target.value).value)}
    />
  )
}

type MoneyProps = NumericProps & { currency?: string; currencyDisplay?: 'symbol' | 'code' }

export function MoneyInput({ currency = 'TRY', currencyDisplay = 'symbol', ...props }: MoneyProps) {
  const unit = currencyDisplay === 'symbol' && currency === 'TRY' ? '₺' : currency
  return <DecimalInput placeholder="0,00" unit={unit} {...props} />
}

export function QuantityInput(props: DecimalProps) {
  return <DecimalInput precision={6} placeholder="0" {...props} />
}

export function PercentageInput(props: NumericProps) {
  return <DecimalInput unit="%" placeholder="0" {...props} />
}

const amountFormat = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 20,
})

export function AmountText({
  value,
  currency = 'TRY',
  format,
  className = '',
  ...props
}: Omit<ComponentProps<'span'>, 'children'> & {
  value: number
  currency?: string
  format?: (value: number) => string
}) {
  return (
    <span {...props} className={'amount-text ' + className}>
      {!Number.isFinite(value)
        ? '—'
        : format
          ? format(value)
          : amountFormat.format(value) + ' ' + (currency === 'TRY' ? '₺' : currency)}
    </span>
  )
}

type DateProps = TextProps & {
  onChange: (text: string, iso: string | null) => void
  min?: string
  max?: string
  showToday?: boolean
}

export function DateInput({ value, onChange, min, max, onBlur, showToday = true, ...props }: DateProps) {
  function read(text: string) {
    const iso = parseDateInput(text)
    if (!iso) return { iso: null, issue: text ? 'Geçerli bir tarih girin: GG.AA.YYYY.' : undefined }
    if (min && iso < min) return { iso: null, issue: 'En erken ' + dateText(min) + ' seçilebilir.' }
    if (max && iso > max) return { iso: null, issue: 'En geç ' + dateText(max) + ' seçilebilir.' }
    return { iso }
  }
  function update(text: string) {
    onChange(text, read(text).iso)
  }
  const { iso, issue } = read(value)
  return (
    <FinancialField
      placeholder="GG.AA.YYYY"
      {...props}
      inputMode="numeric"
      value={value}
      issue={issue}
      onChange={(e) => update(e.target.value)}
      onBlur={(e) => {
        if (!props.readOnly && iso && value !== dateText(iso)) onChange(dateText(iso), iso)
        onBlur?.(e)
      }}
      action={
        showToday &&
        !props.readOnly && (
          <Button
            size={props.size}
            disabled={props.disabled}
            onClick={() =>
              update(
                new Date().toLocaleDateString('tr-TR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                }),
              )
            }
          >
            Bugün
          </Button>
        )
      }
    />
  )
}
