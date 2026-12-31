import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react'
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

function useField(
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

function FieldFrame({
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
  const message = error ? (
    <span id={messageId} className="field-error" role="alert">
      {error}
    </span>
  ) : (
    hint && (
      <span id={messageId} className="field-hint">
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
      className={framed ? 'field' + (full ? ' full' : '') + (error ? ' invalid' : '') : 'field-contents'}
      data-field-width={fieldWidth}
    >
      {label && (
        <label htmlFor={id}>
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
  const group = useContext(InputGroupContext)
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  const { nativeSize, controlSize } = splitSize(size)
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
  size,
  ...props
}: SizedProps<'select'> & FieldProps & { options: readonly Option[] }) {
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  const { nativeSize, controlSize } = splitSize(size)
  return (
    <FieldFrame {...field} inline>
      <select {...props} {...control} size={nativeSize} data-size={controlSize}>
        {options.map((o) => {
          const [v, text] = typeof o === 'object' ? o : [o, o]
          return (
            <option value={v} key={v}>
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
  placeholder = 'Ara…',
  className = '',
  size,
  ...props
}: Omit<SizedProps<'input'>, 'type'> & { label: string }) {
  const { nativeSize, controlSize } = splitSize(size)
  return (
    <label className={'searchbox ' + className} data-size={controlSize}>
      <Icon name="search" size="small" />
      <input
        type="search"
        size={nativeSize}
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
        {...props}
      />
    </label>
  )
}

type ComboProps = FieldProps & {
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
  size = 'default',
  value,
  onChange,
  placeholder = 'Ara ve seç…',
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
}: ComboProps) {
  const { field, control } = useField({ label, id: explicitId, hint, error, fieldWidth, full, required })
  const { id } = control
  const input = useRef<HTMLInputElement>(null)
  const [expanded, setExpanded] = useState(false)
  const open = expanded && !disabled && !readOnly
  const [term, setTerm] = useState<string | null>(null)
  const beforeEditing = useRef(value)
  const [highlighted, setHighlighted] = useState<string | null>(null)
  const query = norm(term)
  const shown = options.filter(([id, label]) => id && norm(label).includes(query))
  const listOpen = open && (!allowCustomValue || shown.length > 0)
  const selected =
    (value && options.find(([id]) => id === value)?.[1]) ?? (allowCustomValue ? value : '')
  // Free entry keeps the typed value unless the user explicitly navigates to a suggestion.
  const activeKey = highlighted ?? (query && !allowCustomValue ? shown[0]?.[0] : value)
  const active = shown.findIndex(([key]) => key === activeKey)
  const activeId = open && active >= 0 ? id + '-' + active : undefined
  // The visible option label may change to a shorter editable value on focus.
  // Select after React writes it so the first keystroke replaces the whole value.
  useLayoutEffect(() => {
    if (allowCustomValue && term === null && document.activeElement === input.current) {
      input.current?.select()
    }
  }, [allowCustomValue, open, term])
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [activeId])
  function close() {
    setExpanded(false)
    setTerm(null)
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
          aria-controls={id + '-list'}
          aria-autocomplete="list"
          autoComplete="off"
          aria-activedescendant={activeId}
          disabled={disabled}
          readOnly={readOnly}
          ref={input}
          value={open ? (term ?? (allowCustomValue ? value : selected)) : selected}
          placeholder={placeholder}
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
              e.preventDefault()
              if (shown[active]) choose(shown[active][0])
              else close()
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
          aria-label={value ? 'Seçimi temizle' : 'Seçenekleri aç'}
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
        <div id={id + '-list'} role="listbox" aria-label={label} hidden={!listOpen}>
          {!shown.length && !allowCustomValue && <div className="muted">Sonuç bulunamadı</div>}
          {shown.map(([k, text], i) => (
            <div
              id={id + '-' + i}
              key={k}
              role="option"
              aria-selected={value === k}
              className={active === i ? 'focused' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => setHighlighted(k)}
              onClick={() => choose(k)}
            >
              {text}
            </div>
          ))}
        </div>
      </div>
    </FieldFrame>
  )
}
