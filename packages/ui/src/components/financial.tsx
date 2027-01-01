import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import {
  currencyUnit,
  decimalNumber,
  formatDecimal,
  isEnglishLocale,
  parseDecimalDraft,
  type DecimalDraft,
  type DecimalFormatOptions,
  type DecimalOptions,
} from '../decimal.js'
import { dateText, parseDateInput } from '../financialValues.js'
import { useDefter } from '../provider.js'
import { Field, Input, InputGroup } from './fields.js'
import { Button, type ControlSize } from './primitives.js'

type TextProps = Omit<
  ComponentProps<typeof Input>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'size' | 'min' | 'max' | 'step'
> & {
  value: string
  size?: ControlSize
}

// Keep the locale of the accepted text, not just the latest provider locale.
// An edit and a locale switch can be batched together (e.g. a blur handler);
// if the parent rejects the edit, the previous draft still owns its locale.
function useDraftLocale(value: string, locale: string) {
  const [accepted, setAccepted] = useState({ value, locale })
  const [edit, setEdit] = useState<typeof accepted>()
  const source = edit?.value === value ? edit : accepted.value === value ? accepted : { value, locale }
  if (source !== accepted) setAccepted(source)
  if (edit) setEdit(undefined)
  return [source.locale, (text: string) => setEdit({ value: text, locale })] as const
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
  ref,
  ...props
}: ComponentProps<typeof Input> & {
  issue?: string
  unit?: ReactNode
  stretch?: boolean
  action?: ReactNode
}) {
  const [touched, setTouched] = useState(false)
  const problem = error || issue
  const message = error || (touched ? issue : undefined)
  const input = useRef<HTMLInputElement>(null)
  const grouped = unit != null || !!stretch
  useLayoutEffect(() => {
    input.current?.setCustomValidity(problem || '')
  }, [problem, grouped])
  const attach = useCallback(
    (node: HTMLInputElement | null) => {
      input.current = node
      if (typeof ref === 'function') return ref(node)
      if (ref) ref.current = node
    },
    [ref],
  )
  // Inserting an error between pointer down and up moves the next button
  // out from under the pointer. Native validity is already set; defer only its label.
  function revealIssue(node: HTMLInputElement, next: Element | null) {
    if (next?.matches?.(':active')) {
      requestAnimationFrame(() => {
        if (node.isConnected && node.ownerDocument.activeElement !== node) revealIssue(node, next)
      })
    } else setTouched(true)
  }
  const control = (
    <Input
      {...props}
      ref={attach}
      onChange={(event) => {
        setTouched(false)
        onChange?.(event)
      }}
      onBlur={(event) => {
        revealIssue(event.currentTarget, event.relatedTarget)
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
      id={id}
      label={label}
      fieldWidth={fieldWidth}
      full={full}
      required={required}
      hint={hint}
      error={message}
    >
      {grouped ? (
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
type DraftChange = (draft: DecimalDraft) => void

type NumericProps = TextProps &
  Omit<DecimalOptions, 'locale'> & {
    showUnit?: boolean
    stretch?: boolean
    onChange?: DecimalChange
    /** Opt into exact text validation, even for values the numeric callback cannot represent. */
    onDecimalChange?: DraftChange
  } & ({ onChange: DecimalChange } | { onDecimalChange: DraftChange } | { readOnly: true })

export type DecimalInputProps = NumericProps & { unit?: ReactNode }
export type QuantityInputProps = DecimalInputProps
export type PercentageInputProps = NumericProps

export function DecimalInput({
  value,
  onChange,
  onDecimalChange,
  min,
  max,
  precision: explicitPrecision,
  allowNegative,
  negativeDisplay,
  unit,
  showUnit = true,
  className = '',
  ...props
}: DecimalInputProps) {
  const { locale, defaults, t } = useDefter()
  const [draftLocale, remember] = useDraftLocale(value, locale)
  const precision = explicitPrecision ?? defaults.DecimalInput?.decimals ?? 2
  const options = { precision, min, max, allowNegative, negativeDisplay, locale }
  function issue(draft: DecimalDraft) {
    if (draft.status === 'empty') return
    if (draft.status === 'valid') {
      if (!onDecimalChange && decimalNumber(draft) == null)
        return t('financial.unsafe', 'Bu değer sayı olarak kayıpsız aktarılamıyor.')
      return
    }
    if (draft.status === 'invalid') {
      switch (draft.reason) {
        case 'configuration':
          return t('financial.configuration', 'Geçersiz basamak veya sınır ayarı.')
        case 'negative':
          return t('financial.negative', 'Negatif değer giremezsiniz.')
        case 'min':
          return t('financial.min', 'En az {value} girin.').replace(
            '{value}',
            formatDecimal(min, { locale }),
          )
        case 'max':
          return t('financial.max', 'En çok {value} girin.').replace(
            '{value}',
            formatDecimal(max, { locale }),
          )
      }
    }
    return precision
      ? t('financial.number', 'Virgülden sonra en çok {n} basamakla geçerli bir sayı girin.').replace(
          '{n}',
          String(precision),
        )
      : t('financial.integer', 'Geçerli bir tam sayı girin.')
  }
  return (
    <FinancialField
      lang={value && draftLocale !== locale ? draftLocale : undefined}
      {...props}
      inputMode="decimal"
      className={'right ' + className}
      value={value}
      unit={showUnit ? unit : undefined}
      issue={
        props.readOnly ? undefined : issue(parseDecimalDraft(value, { ...options, locale: draftLocale }))
      }
      onChange={(e) => {
        const draft = parseDecimalDraft(e.target.value, options)
        remember(draft.text)
        onChange?.(draft.text, decimalNumber(draft))
        onDecimalChange?.(draft)
      }}
    />
  )
}

export type MoneyUsage = 'payment' | 'unitPrice'
type CurrencyProps = Pick<DecimalFormatOptions, 'currency' | 'currencyDisplay'> & {
  usage?: MoneyUsage
  currencyDecimals?: Readonly<Record<string, number>>
}

function useMoney({ currency, usage = 'payment', currencyDecimals }: CurrencyProps) {
  const { locale, defaults } = useDefter()
  const money = defaults.MoneyInput
  const code = currency ?? money?.currency ?? 'TRY'
  // A unit price may need more places than the settlement currency.
  const decimals =
    currencyDecimals?.[code] ??
    (usage === 'unitPrice' ? 6 : (money?.currencyDecimals?.[code] ?? money?.decimals ?? 2))
  return { locale, code, decimals }
}

export type MoneyInputProps = NumericProps & CurrencyProps

export function MoneyInput({
  currency,
  currencyDisplay,
  usage,
  currencyDecimals,
  precision,
  ...props
}: MoneyInputProps) {
  const { locale, code, decimals } = useMoney({ currency, usage, currencyDecimals })
  const limit = precision ?? decimals
  return (
    <DecimalInput
      placeholder={formatDecimal(0, { minimumFractionDigits: limit, locale })}
      precision={limit}
      unit={currencyUnit(code, currencyDisplay, locale)}
      {...props}
    />
  )
}

export function QuantityInput(props: QuantityInputProps) {
  return <DecimalInput precision={6} placeholder="0" {...props} />
}

export function PercentageInput(props: PercentageInputProps) {
  return <DecimalInput unit="%" placeholder="0" {...props} />
}

export type NumberTextProps = Omit<ComponentProps<'span'>, 'children'> &
  Pick<DecimalFormatOptions, 'negativeDisplay' | 'minimumFractionDigits' | 'useGrouping'> &
  (
    | { value: number; format?: (value: number) => string }
    | { value: number | string | null | undefined; format?: never }
  )

export type AmountTextProps = NumberTextProps & CurrencyProps

export function NumberText({
  value,
  format,
  minimumFractionDigits,
  negativeDisplay,
  useGrouping,
  className = '',
  ...props
}: NumberTextProps) {
  const { locale } = useDefter()
  return (
    <span {...props} className={'number-text ' + className}>
      {format && Number.isFinite(value)
        ? format(value)
        : formatDecimal(value, { locale, minimumFractionDigits, negativeDisplay, useGrouping })}
    </span>
  )
}

export function AmountText({
  value,
  currency,
  currencyDisplay,
  usage,
  currencyDecimals,
  format,
  minimumFractionDigits,
  negativeDisplay,
  useGrouping,
  className = '',
  ...props
}: AmountTextProps) {
  const { locale, code, decimals } = useMoney({ currency, usage, currencyDecimals })
  return (
    <span {...props} className={'amount-text ' + className}>
      {format && Number.isFinite(value)
        ? format(value)
        : formatDecimal(value, {
            locale,
            currency: code,
            currencyDisplay,
            minimumFractionDigits: minimumFractionDigits ?? decimals,
            negativeDisplay,
            useGrouping,
          })}
    </span>
  )
}

type DateChange = (text: string, iso: string | null) => void
export type DateInputProps = TextProps & {
  min?: string
  max?: string
  showToday?: boolean
} & ({ onChange: DateChange } | { readOnly: true; onChange?: DateChange })

export function DateInput({
  value,
  onChange,
  min,
  max,
  onBlur,
  showToday = true,
  ...props
}: DateInputProps) {
  const { locale, defaults, t } = useDefter()
  const [draftLocale, remember] = useDraftLocale(value, locale)
  const pattern = isEnglishLocale(locale) ? 'MM/DD/YYYY' : 'GG.AA.YYYY'
  function read(text: string, source: string) {
    const iso = parseDateInput(text, source)
    if (!iso)
      return {
        iso: null,
        issue: text
          ? t('date.invalid', 'Geçerli bir tarih girin: {pattern}.').replace('{pattern}', pattern)
          : undefined,
      }
    if (min && iso < min)
      return {
        iso: null,
        issue: t('date.min', 'En erken {date} seçilebilir.').replace('{date}', dateText(min, locale)),
      }
    if (max && iso > max)
      return {
        iso: null,
        issue: t('date.max', 'En geç {date} seçilebilir.').replace('{date}', dateText(max, locale)),
      }
    return { iso }
  }
  function update(text: string, day = read(text, locale).iso) {
    remember(text)
    onChange?.(text, day)
  }
  const { iso, issue } = read(value, draftLocale)
  return (
    <FinancialField
      lang={value && draftLocale !== locale ? draftLocale : undefined}
      placeholder={defaults.DateInput?.placeholder ?? pattern}
      {...props}
      inputMode="numeric"
      value={value}
      issue={props.readOnly ? undefined : issue}
      onChange={(e) => update(e.target.value)}
      onBlur={(e) => {
        if (!props.readOnly && iso && draftLocale === locale) {
          const formatted = dateText(iso, locale)
          if (value !== formatted) update(formatted, iso)
        }
        onBlur?.(e)
      }}
      action={
        showToday &&
        !props.readOnly && (
          <Button
            size={props.size}
            disabled={props.disabled}
            onClick={() => {
              const now = new Date()
              const today = [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, '0'),
                String(now.getDate()).padStart(2, '0'),
              ].join('-')
              update(dateText(today, locale))
            }}
          >
            {t('date.today', 'Bugün')}
          </Button>
        )
      }
    />
  )
}
