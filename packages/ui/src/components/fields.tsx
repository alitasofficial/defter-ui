import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react'
import { useDefter } from '../provider.js'
import { norm } from '../utils.js'
import { Icon } from './Icon.js'
import type { ControlSize } from './primitives.js'

type SizedProps<T extends 'input' | 'select'> = Omit<ComponentProps<T>, 'size'> & {
  size?: ControlSize | number
}

// Numeric sizes still set the native character width or visible option count.
function splitSize(size: ControlSize | number = 'default') {
  return typeof size === 'number' ? { nativeSize: size, controlSize: 'default' } : { controlSize: size }
}

export type FieldWidth = 'small' | 'medium'

type FieldProps = {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  fieldWidth?: FieldWidth
  full?: boolean
  required?: boolean
  id?: string
}

type FieldControl = Pick<
  ComponentProps<'input'>,
  'aria-invalid' | 'aria-describedby' | 'required' | 'id'
>
const FieldContext = createContext<FieldControl | null>(null)

function descriptions(...ids: (string | undefined)[]) {
  return [...new Set(ids.join(' ').split(/\s+/).filter(Boolean))].join(' ') || undefined
}

export function useField(
  { label, hint, error, fieldWidth, full, required, id }: FieldProps,
  aria: Pick<FieldControl, 'aria-invalid' | 'aria-describedby'> = {},
) {
  const uid = useId()
  const parent = useContext(FieldContext)
  // Hints and validation messages belong to the same control, not a new field.
  const inherited = !label && (!id || id === parent?.id) ? parent : null
  const fieldId = id || inherited?.id || uid
  const messageId = hint || error ? (inherited ? uid : fieldId) + '-message' : undefined
  const control = {
    id: fieldId,
    required: required ?? inherited?.required,
    'aria-invalid': error || inherited?.['aria-invalid'] ? true : aria['aria-invalid'],
    'aria-describedby': descriptions(
      aria['aria-describedby'],
      inherited?.['aria-describedby'],
      messageId,
    ),
  } satisfies FieldControl
  return {
    // A layout-only Field can contain several inputs, each with its own id.
    linked: !!(id || label || inherited?.id),
    field: {
      id: fieldId,
      label,
      hint,
      error,
      messageId,
      fieldWidth,
      full: !inherited && full,
      required: control.required,
      embedded: !!inherited,
    },
    control,
  }
}

// A composite Field can contain a Stack and actions alongside its labelled control.
export function Field({ children, ...props }: FieldProps & { children: ReactNode }) {
  // Reuse a single control's explicit id, never the id of an enclosing layout.
  const directId =
    isValidElement<FieldProps & { children?: ReactNode }>(children) &&
    children.props.children == null &&
    !children.props.label
      ? children.props.id
      : undefined
  const { field, control, linked } = useField({ ...props, id: props.id || directId })
  return (
    <FieldFrame {...field}>
      <FieldContext value={linked ? control : { ...control, id: undefined }}>{children}</FieldContext>
    </FieldFrame>
  )
}

export function FieldFrame({
  id,
  label,
  hint,
  error,
  messageId,
  fieldWidth,
  full,
  required,
  embedded,
  inline,
  children,
}: ReturnType<typeof useField>['field'] & { children: ReactNode; inline?: boolean }) {
  const { defaults } = useDefter()
  const names = defaults.Field?.classNames
  const message = error ? (
    <span
      id={messageId}
      data-defter-slot={names ? 'field-error' : undefined}
      className={['field-error', names?.error].filter(Boolean).join(' ')}
      role="alert"
    >
      {error}
    </span>
  ) : (
    hint && (
      <span
        id={messageId}
        data-defter-slot={names ? 'field-hint' : undefined}
        className={['field-hint', names?.hint].filter(Boolean).join(' ')}
      >
        {hint}
      </span>
    )
  )

  if (embedded && !fieldWidth)
    return (
      <>
        {children}
        {message}
      </>
    )
  // Toggle layout, not the parent element. Reparenting remounts native inputs and loses the draft.
  const framed = label || message || full || fieldWidth
  const Container = inline && !label && !full && !fieldWidth ? 'span' : 'div'
  return (
    <Container
      className={[
        framed ? 'field' + (full ? ' full' : '') + (error ? ' invalid' : '') : 'field-contents',
        names?.root,
      ]
        .filter(Boolean)
        .join(' ')}
      data-defter-slot={names ? 'field-root' : undefined}
      data-field-width={fieldWidth}
    >
      {label && (
        <label
          htmlFor={id}
          data-defter-slot={names ? 'field-label' : undefined}
          className={names?.label}
        >
          {label}
          {required && (
            <span className="required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      {children}
      {message}
    </Container>
  )
}
type Affixes = {
  prefix?: ReactNode
  suffix?: ReactNode
  stretch?: boolean
}

export type InputGroupProps = Affixes & { children: ReactElement }
const InputGroupContext = createContext<Affixes | null>(null)

// The input owns the label, hint and error. Put the joined frame inside that field,
// rather than stretching the adornments across the label and the help text.
export function InputGroup({ children, ...affixes }: InputGroupProps) {
  return <InputGroupContext value={affixes}>{children}</InputGroupContext>
}

export function Input({
  label,
  hint,
  error,
  fieldWidth,
  full,
  required,
  id,
  size,
  ...props
}: SizedProps<'input'> & FieldProps) {
  const { defaults } = useDefter()
  const group = useContext(InputGroupContext)
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  const { nativeSize, controlSize } = splitSize(size ?? defaults.Input?.size)
  const prefixId = group?.prefix != null ? control.id + '-prefix' : undefined
  const unitId = group?.suffix != null ? control.id + '-unit' : undefined
  const description = descriptions(prefixId, unitId, control['aria-describedby'])
  const input = (
    <input
      {...props}
      {...control}
      aria-describedby={description}
      size={nativeSize}
      data-size={controlSize}
    />
  )
  if (!group)
    return (
      <FieldFrame {...field} inline>
        {input}
      </FieldFrame>
    )
  return (
    <FieldFrame {...field}>
      <InputGroupContext value={null}>
        <FieldContext value={null}>
          <div className="input-group" data-size={controlSize} data-stretch={group.stretch || undefined}>
            {prefixId && (
              <span className="input-addon" id={prefixId}>
                {group.prefix}
              </span>
            )}
            {input}
            {unitId && (
              <span className="input-addon" id={unitId}>
                {group.suffix}
              </span>
            )}
          </div>
        </FieldContext>
      </InputGroupContext>
    </FieldFrame>
  )
}
export function Textarea({
  label,
  hint,
  error,
  fieldWidth,
  full = true,
  required,
  id,
  ...props
}: ComponentProps<'textarea'> & FieldProps) {
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  return (
    <FieldFrame {...field} inline>
      <textarea {...props} {...control} />
    </FieldFrame>
  )
}

export type AutoGrowTextareaProps = Omit<ComponentProps<typeof Textarea>, 'rows'> & {
  size?: ControlSize
}

const nativeSizing = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')

function fitTextarea(node: HTMLTextAreaElement) {
  node.style.height = 'auto'
  const border = node.offsetHeight - node.clientHeight
  node.style.height = node.scrollHeight + border + 'px'
}

export function AutoGrowTextarea({
  size = 'default',
  full = false,
  ref,
  ...props
}: AutoGrowTextareaProps) {
  const area = useRef<HTMLTextAreaElement>(null)
  useImperativeHandle(nativeSizing ? null : ref, () => area.current!)
  // Only browsers without native field sizing need measurements or a width observer.
  const fallback = useCallback((node: HTMLTextAreaElement | null) => {
    area.current = node
    if (!node) return
    const fit = () => fitTextarea(node)
    let width = node.clientWidth
    const observer = new ResizeObserver(() => {
      if (width === node.clientWidth) return
      width = node.clientWidth
      fit()
    })
    observer.observe(node)
    const form = node.form
    const reset = () => queueMicrotask(fit)
    form?.addEventListener('reset', reset)
    node.addEventListener('input', fit)
    return () => {
      area.current = null
      observer.disconnect()
      node.removeEventListener('input', fit)
      form?.removeEventListener('reset', reset)
    }
  }, [])
  useLayoutEffect(() => {
    if (area.current) fitTextarea(area.current)
  }, [props.value, props.defaultValue, size])

  return (
    <Textarea
      {...props}
      ref={nativeSizing ? ref : fallback}
      full={full}
      rows={1}
      data-autogrow=""
      data-size={size}
    />
  )
}

export type Option = string | number | readonly [string | number, string]
export function Select({
  label,
  hint,
  error,
  fieldWidth,
  full,
  required,
  id,
  options,
  disabledOptions,
  size,
  ...props
}: SizedProps<'select'> &
  FieldProps & { options: readonly Option[]; disabledOptions?: readonly (string | number)[] }) {
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  const { defaults } = useDefter()
  const { nativeSize, controlSize } = splitSize(size ?? defaults.Select?.size)
  return (
    <FieldFrame {...field} inline>
      <select {...props} {...control} size={nativeSize} data-size={controlSize}>
        {options.map((o) => {
          const [v, text] = typeof o === 'object' ? o : [o, o]
          return (
            <option value={v} key={v} disabled={disabledOptions?.includes(v)}>
              {text}
            </option>
          )
        })}
      </select>
    </FieldFrame>
  )
}
export function Checkbox({
  label,
  indeterminate,
  ...props
}: Omit<ComponentProps<'input'>, 'type' | 'ref'> & { label?: ReactNode; indeterminate?: boolean }) {
  const control = (
    <input
      {...props}
      type="checkbox"
      ref={(node) => {
        if (node) node.indeterminate = !!indeterminate
      }}
    />
  )
  return label ? (
    <label className="checkrow">
      {control}
      {label}
    </label>
  ) : (
    control
  )
}
export function SearchInput({
  label,
  placeholder,
  className = '',
  size,
  ...props
}: Omit<SizedProps<'input'>, 'type'> & { label: string }) {
  const { defaults, t } = useDefter()
  const { nativeSize, controlSize } = splitSize(size ?? defaults.SearchInput?.size)
  return (
    <label className={'searchbox ' + className} data-size={controlSize}>
      <Icon name="search" size="small" />
      <input
        type="search"
        size={nativeSize}
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder ?? defaults.SearchInput?.placeholder ?? t('common.search', 'Ara…')}
        {...props}
      />
    </label>
  )
}

export type ComboboxProps = FieldProps & {
  ref?: ComponentProps<'input'>['ref']
  onSearchChange?: (query: string) => void
  /** Set false when options are filtered remotely. */
  filter?: boolean
  selectedLabel?: string
  loading?: boolean
  emptyMessage?: string
  /** Cap results returned to the list, independent of the rendering window. */
  limit?: number
  options: readonly (readonly [string, string])[]
  size?: ControlSize
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  name?: string
  label: string
  'aria-label'?: string
  allowCustomValue?: boolean
  stretch?: boolean
  inputMode?: ComponentProps<'input'>['inputMode']
}
export function Combobox({
  options,
  size: explicitSize,
  value,
  onChange,
  placeholder,
  ref,
  onSearchChange,
  filter = true,
  selectedLabel,
  loading = false,
  emptyMessage,
  limit,
  label,
  id: explicitId,
  hint,
  error,
  fieldWidth,
  full,
  disabled,
  readOnly,
  required,
  name,
  'aria-label': ariaLabel,
  allowCustomValue = false,
  stretch,
  inputMode,
}: ComboboxProps) {
  const { t, defaults } = useDefter()
  const size = explicitSize ?? defaults.Combobox?.size ?? 'default'
  const { field, control } = useField({ label, id: explicitId, hint, error, fieldWidth, full, required })
  const { id } = control
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState(0)
  const [rowHeight, setRowHeight] = useState(34)
  useImperativeHandle(ref, () => input.current!, [])
  const [expanded, setExpanded] = useState(false)
  const open = expanded && !disabled && !readOnly
  const [term, setTerm] = useState<string | null>(null)
  const beforeEditing = useRef(value)
  const [highlighted, setHighlighted] = useState<string | null>(null)
  const query = norm(term)
  const shown = useMemo(() => {
    if (!open || loading) return []
    const filtered = options.filter(
      ([key, label]) => key && (!filter || !query || norm(label).includes(query)),
    )
    return limit !== undefined && Number.isFinite(limit)
      ? filtered.slice(0, Math.max(0, limit))
      : filtered
  }, [open, loading, filter, options, query, limit])
  const listOpen = open && shown.length > 0
  const selected = value
    ? (options.find(([key]) => key === value)?.[1] ?? selectedLabel ?? (allowCustomValue ? value : ''))
    : ''
  const activeKey = highlighted ?? (query && !allowCustomValue ? shown[0]?.[0] : value)
  const active = activeKey ? shown.findIndex(([key]) => key === activeKey) : -1
  const activeId = listOpen && active >= 0 ? id + '-' + active : undefined
  const virtual = shown.length > 100
  const start = virtual ? Math.max(0, Math.min(shown.length - 40, offset - 10)) : 0
  const end = virtual ? Math.min(shown.length, start + 40) : shown.length
  const indexes = Array.from({ length: end - start }, (_, i) => i + start)
  // A referenced active option must exist even when the user scrolls it out of view.
  if (virtual && active >= 0 && (active < start || active >= end)) indexes.push(active)
  useLayoutEffect(() => {
    const node = list.current
    if (!virtual || !node) return
    const first = node.querySelector<HTMLElement>('[role=option]')
    if (!first) return
    const measure = () => setRowHeight(first.offsetHeight || 34)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(first)
    return () => observer.disconnect()
  }, [virtual, start])
  // The visible option label may change to a shorter editable value on focus.
  // Select after React writes it so the first keystroke replaces the whole value.
  useLayoutEffect(() => {
    if (allowCustomValue && term === null && document.activeElement === input.current) {
      input.current?.select()
    }
  }, [allowCustomValue, open, term])
  useLayoutEffect(() => {
    const node = list.current
    if (!node) return
    if (!activeId) {
      node.scrollTop = 0
      return
    }
    const option = document.getElementById(activeId)
    if (!option) return
    if (option.offsetTop < node.scrollTop) node.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > node.scrollTop + node.clientHeight)
      node.scrollTop = option.offsetTop + option.offsetHeight - node.clientHeight
  }, [activeId, rowHeight, query])
  function close() {
    if (term) onSearchChange?.('')
    setExpanded(false)
    setTerm(null)
    setOffset(0)
    setHighlighted(null)
  }
  function choose(id: string) {
    if (id !== value) onChange(id)
    close()
  }
  return (
    <FieldFrame {...field}>
      <div className="combobox" data-size={size} data-stretch={stretch || undefined}>
        {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        <input
          {...control}
          role="combobox"
          aria-label={ariaLabel}
          inputMode={inputMode}
          aria-expanded={listOpen}
          aria-controls={listOpen ? id + '-list' : undefined}
          aria-busy={loading || undefined}
          aria-autocomplete="list"
          autoComplete="off"
          aria-activedescendant={activeId}
          disabled={disabled}
          readOnly={readOnly}
          ref={input}
          value={open ? (term ?? (allowCustomValue ? value : selected)) : selected}
          placeholder={
            placeholder ?? defaults.Combobox?.placeholder ?? t('combo.placeholder', 'Ara ve seç…')
          }
          onFocus={(e) => {
            if (!readOnly) setExpanded(true)
            e.target.select()
          }}
          onClick={() => !readOnly && setExpanded(true)}
          onBlur={close}
          onChange={(e) => {
            if (allowCustomValue) {
              if (term === null) beforeEditing.current = value
              onChange(e.target.value)
            }
            setTerm(e.target.value)
            setOffset(0)
            onSearchChange?.(e.target.value)
            setExpanded(true)
            setHighlighted(null)
          }}
          onKeyDown={(e) => {
            if (readOnly || e.nativeEvent.isComposing) return
            if (e.key === 'Escape' && open) {
              e.stopPropagation()
              e.preventDefault()
              if (allowCustomValue && term !== null) onChange(beforeEditing.current)
              close()
            }
            if (e.key === 'Enter' && open) {
              if (allowCustomValue && !shown[active]) {
                close()
                return
              }
              e.preventDefault()
              if (shown[active]) choose(shown[active][0])
              else close()
            }
            if (listOpen && (e.key === 'Home' || e.key === 'End') && !allowCustomValue) {
              e.preventDefault()
              setHighlighted(shown[e.key === 'Home' ? 0 : shown.length - 1][0])
            }
            if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault()
              setExpanded(true)
              if (!shown.length || (!open && active >= 0)) return
              const down = e.key === 'ArrowDown'
              const start = active < 0 ? (down ? -1 : 0) : active
              const next = (start + shown.length + (down ? 1 : -1)) % shown.length
              setHighlighted(shown[next][0])
            }
          }}
        />
        <button
          type="button"
          tabIndex={value ? 0 : -1}
          disabled={disabled || readOnly}
          aria-label={value ? t('combo.clear', 'Seçimi temizle') : t('combo.open', 'Seçenekleri aç')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (value) {
              input.current?.focus()
              choose('')
              return
            }
            if (open) close()
            else {
              input.current?.focus()
              setExpanded(true)
            }
          }}
        >
          <Icon name={value ? 'x' : 'chevron-down'} />
        </button>
        {open && (loading || (!shown.length && !allowCustomValue)) && (
          <div role="status" className="combo-message muted">
            {loading
              ? t('common.loading', 'Yükleniyor…')
              : (emptyMessage ?? t('combo.empty', 'Sonuç bulunamadı'))}
          </div>
        )}
        {listOpen && (
          <div
            id={id + '-list'}
            role="listbox"
            aria-label={label}
            ref={list}
            data-windowed={virtual || undefined}
            onScroll={
              virtual
                ? (event) => setOffset(Math.floor(event.currentTarget.scrollTop / rowHeight))
                : undefined
            }
          >
            {virtual && (
              <span
                aria-hidden="true"
                className="combo-extent"
                style={{ height: shown.length * rowHeight }}
              />
            )}
            {indexes.map((i) => {
              const [k, text] = shown[i]
              return (
                <div
                  id={id + '-' + i}
                  key={k}
                  role="option"
                  aria-selected={value === k}
                  aria-setsize={shown.length}
                  aria-posinset={i + 1}
                  title={virtual ? text : undefined}
                  style={virtual ? { top: i * rowHeight } : undefined}
                  className={active === i ? 'focused' : ''}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setHighlighted(k)}
                  onClick={() => choose(k)}
                >
                  {text}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </FieldFrame>
  )
}
