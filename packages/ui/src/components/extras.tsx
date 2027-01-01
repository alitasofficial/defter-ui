import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react'
import { flushSync } from 'react-dom'
import { useDefter } from '../provider.js'
import { FieldFrame, useField, type Input } from './fields.js'
import { Icon } from './Icon.js'
import type { ControlSize } from './primitives.js'

export type VisuallyHiddenProps = ComponentProps<'span'>

export function VisuallyHidden({ className = '', ...props }: VisuallyHiddenProps) {
  return <span {...props} className={'df-visually-hidden ' + className} />
}

/** @internal Keep the real control exposed to forms; reset only after all event handlers have run. */
export function useFormInput(
  ref: Ref<HTMLInputElement> | undefined,
  form: string | undefined,
  onReset: () => void,
) {
  const input = useRef<HTMLInputElement>(null)
  const handler = useRef(onReset)
  useImperativeHandle(ref, () => input.current!, [])
  useLayoutEffect(() => {
    handler.current = onReset
  })
  useEffect(() => {
    const owner = input.current?.form
    if (!owner) return
    let timer: number | undefined
    function reset(event: Event) {
      // A microtask can run before React's delegated onReset cancels the reset.
      timer = window.setTimeout(() => {
        if (!event.defaultPrevented) handler.current()
      }, 0)
    }
    owner.addEventListener('reset', reset)
    return () => {
      window.clearTimeout(timer)
      owner.removeEventListener('reset', reset)
    }
  }, [form])
  return input
}

export type FileInputProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'value' | 'defaultValue' | 'checked' | 'defaultChecked' | 'children' | 'readOnly' | 'size'
> & { size?: ControlSize }

export function FileInput({
  label,
  hint,
  error,
  fieldWidth,
  full,
  required,
  id,
  size,
  ref,
  onChange,
  ...props
}: FileInputProps) {
  const { t, defaults } = useDefter()
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  const [names, setNames] = useState<string[]>([])
  const input = useFormInput(ref, props.form, () => setNames([]))
  const controlSize = size ?? defaults.Input?.size ?? 'default'
  const selected = names.join(', ') || t('file.empty', 'Dosya seçilmedi')
  return (
    <FieldFrame {...field}>
      <div className="df-file" data-size={controlSize}>
        <div className="df-file-picker">
          <input
            title={selected}
            {...props}
            {...control}
            ref={input}
            type="file"
            data-size={controlSize}
            onChange={(event) => {
              onChange?.(event)
              setNames(Array.from(event.currentTarget.files ?? [], (file) => file.name))
            }}
          />
          <span aria-hidden="true">
            <Icon name="upload" size="small" />
            {props.multiple ? t('file.chooseMany', 'Dosyaları seç') : t('file.choose', 'Dosya seç')}
          </span>
        </div>
        <div className="df-file-selection">
          <span className="df-file-names" aria-live="polite">
            {selected}
          </span>
          {names.length > 0 && (
            <button
              type="button"
              aria-label={t('file.clear', 'Dosya seçimini temizle')}
              aria-controls={control.id}
              disabled={props.disabled}
              onClick={() => {
                const node = input.current
                if (!node || node.matches(':disabled')) return
                node.value = ''
                node.focus()
                node.dispatchEvent(new Event('input', { bubbles: true }))
                node.dispatchEvent(new Event('change', { bubbles: true }))
              }}
            >
              <Icon name="x" />
            </button>
          )}
        </div>
      </div>
    </FieldFrame>
  )
}

export type PasswordInputProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'children' | 'checked' | 'defaultChecked'
>

export function PasswordInput({
  label,
  hint,
  error,
  fieldWidth,
  full,
  required,
  id,
  size,
  ref,
  autoComplete = 'current-password',
  ...props
}: PasswordInputProps) {
  const { t, defaults } = useDefter()
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  const [visible, setVisible] = useState(false)
  const input = useFormInput(ref, props.form, () => setVisible(false))
  const reveal = visible && !props.disabled
  const controlSize = typeof size === 'number' ? 'default' : (size ?? defaults.Input?.size ?? 'default')
  useEffect(() => {
    if (props.disabled) setVisible(false)
  }, [props.disabled, setVisible])
  return (
    <FieldFrame {...field}>
      <div className="input-group df-password" data-size={controlSize}>
        <input
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          {...props}
          {...control}
          ref={input}
          size={typeof size === 'number' ? size : undefined}
          data-size={controlSize}
          type={reveal ? 'text' : 'password'}
        />
        <button
          type="button"
          disabled={props.disabled}
          aria-controls={control.id}
          aria-label={
            reveal ? t('password.hide', 'Parolayı gizle') : t('password.show', 'Parolayı göster')
          }
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setVisible(!reveal)}
        >
          <Icon name={reveal ? 'lock-keyhole' : 'eye'} />
        </button>
      </div>
    </FieldFrame>
  )
}

export type AccordionItem = {
  value: string
  label: ReactNode
  content: ReactNode
  disabled?: boolean
}

export type AccordionProps = Omit<ComponentProps<'div'>, 'children' | 'onChange' | 'defaultValue'> & {
  items: readonly AccordionItem[]
  disabled?: boolean
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  label?: string
} & (
    | {
        multiple?: false
        value?: string | null
        defaultValue?: string | null
        onChange?: (value: string | null) => void
      }
    | {
        multiple: true
        value?: readonly string[]
        defaultValue?: readonly string[]
        onChange?: (value: string[]) => void
      }
  )

function opened(value: string | null | readonly string[] | undefined) {
  return typeof value === 'string' ? [value] : (value ?? [])
}

export function Accordion({
  items,
  multiple,
  value,
  defaultValue,
  onChange,
  disabled,
  headingLevel = 3,
  label,
  id,
  className = '',
  ...props
}: AccordionProps) {
  const uid = useId()
  const base = id ?? uid
  const Heading = `h${headingLevel}` as const
  const [draft, setDraft] = useState(() => opened(defaultValue))
  const active = value === undefined ? draft : opened(value)
  const buttons = useRef(new Map<string, HTMLButtonElement>())

  function toggle(key: string) {
    const next = active.includes(key)
      ? active.filter((item) => item !== key)
      : multiple
        ? [...active, key]
        : [key]
    if (value === undefined) setDraft(next)
    if (multiple) onChange?.(next)
    else onChange?.(next[0] ?? null)
  }

  return (
    <div
      id={base}
      className={'df-accordion ' + className}
      role={label || props['aria-label'] || props['aria-labelledby'] ? 'group' : undefined}
      aria-label={label}
      {...props}
    >
      {items.map((item, index) => {
        const expanded = active.includes(item.value)
        const heading = base + '-heading-' + index
        const panel = base + '-panel-' + index
        const locked = disabled || item.disabled
        return (
          <div key={item.value} className="df-accordion-item">
            <Heading className="df-accordion-heading">
              <button
                ref={(node) => {
                  if (node) buttons.current.set(item.value, node)
                  else buttons.current.delete(item.value)
                }}
                type="button"
                id={heading}
                disabled={locked}
                aria-expanded={expanded}
                aria-controls={panel}
                onClick={() => toggle(item.value)}
                onKeyDown={(event) => {
                  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
                  event.preventDefault()
                  const enabled = items.filter((entry) => !entry.disabled)
                  const current = enabled.indexOf(item)
                  const next =
                    event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? enabled.length - 1
                        : (current + (event.key === 'ArrowUp' ? -1 : 1) + enabled.length) %
                          enabled.length
                  buttons.current.get(enabled[next].value)?.focus()
                }}
              >
                <span>{item.label}</span>
                <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
              </button>
            </Heading>
            <div
              className="df-accordion-content"
              id={panel}
              role={items.length <= 6 ? 'region' : undefined}
              aria-labelledby={heading}
              hidden={!expanded}
              onInvalid={(event) => {
                if (expanded || locked || event.defaultPrevented) return
                const target = event.target as HTMLInputElement
                const first =
                  target.form &&
                  Array.from(target.form.elements).find(
                    (node) => 'willValidate' in node && node.willValidate && node.matches(':invalid'),
                  )
                // Only reveal the first invalid field. Changing a second panel in
                // this validation cycle would hide the field the browser focuses.
                if (!first || first === target) flushSync(() => toggle(item.value))
                if (event.currentTarget.hidden) event.preventDefault()
              }}
            >
              {item.content}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export type ProgressProps = Omit<ComponentProps<'progress'>, 'value' | 'max' | 'children'> & {
  label?: ReactNode
  value?: number | null
  max?: number
  showValue?: boolean
}

export function Progress({ label, value, max = 100, showValue = true, id, ...props }: ProgressProps) {
  const { locale, t } = useDefter()
  const uid = useId()
  const target = id ?? uid
  const known =
    value != null &&
    Number.isFinite(value) &&
    Number.isFinite(max) &&
    max > 0 &&
    value >= 0 &&
    value <= max
  const text = known
    ? new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(value / max)
    : t('common.loading', 'Yükleniyor…')
  return (
    <div className="df-progress">
      {label && <label htmlFor={target}>{label}</label>}
      {showValue && <span aria-hidden="true">{text}</span>}
      <progress
        id={target}
        aria-label={label || props['aria-labelledby'] ? undefined : t('progress.label', 'İlerleme')}
        {...props}
        max={known ? max : undefined}
        value={known ? value : undefined}
      />
    </div>
  )
}
