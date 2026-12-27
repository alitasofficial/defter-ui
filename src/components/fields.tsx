import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { norm } from '../domain/values'
import { Icon } from './Icon'

type FieldProps = {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  full?: boolean
  required?: boolean
  id?: string
}

export function Field({
  label,
  hint,
  error,
  full,
  required,
  id,
  children,
}: FieldProps & { children: ReactNode }) {
  if (!label && !hint && !error) return <>{children}</>
  return (
    <div className={'field' + (full ? ' full' : '') + (error ? ' invalid' : '')}>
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
      {error ? (
        <span id={id + '-message'} className="field-error" role="alert">
          {error}
        </span>
      ) : (
        hint && (
          <span id={id + '-message'} className="field-hint">
            {hint}
          </span>
        )
      )}
    </div>
  )
}
function useField({ label, hint, error, full, required, id }: FieldProps) {
  const uid = useId()
  const fieldId = id || uid
  return {
    field: { label, hint, error, full, required, id: fieldId },
    control: {
      id: fieldId,
      required,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': hint || error ? fieldId + '-message' : undefined,
    },
  }
}
export function Input({
  label,
  hint,
  error,
  full,
  required,
  id,
  ...props
}: ComponentProps<'input'> & FieldProps) {
  const { field, control } = useField({ label, hint, error, full, required, id })
  return (
    <Field {...field}>
      <input {...control} {...props} />
    </Field>
  )
}
export function Textarea({
  label,
  hint,
  error,
  full = true,
  required,
  id,
  ...props
}: ComponentProps<'textarea'> & FieldProps) {
  const { field, control } = useField({ label, hint, error, full, required, id })
  return (
    <Field {...field}>
      <textarea {...control} {...props} />
    </Field>
  )
}
export type Option = string | number | readonly [string | number, string]
export function Select({
  label,
  hint,
  error,
  full,
  required,
  id,
  options,
  ...props
}: ComponentProps<'select'> & FieldProps & { options: readonly Option[] }) {
  const { field, control } = useField({ label, hint, error, full, required, id })
  return (
    <Field {...field}>
      <select {...control} {...props}>
        {options.map((o) => {
          const [v, text] = typeof o === 'object' ? o : [o, o]
          return (
            <option value={v} key={v}>
              {text}
            </option>
          )
        })}
      </select>
    </Field>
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
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { label: string }) {
  return (
    <label className={'searchbox ' + className}>
      <Icon name="search" size={14} />
      <input type="search" autoComplete="off" aria-label={label} placeholder={placeholder} {...props} />
    </label>
  )
}

type ComboProps = {
  options: readonly (readonly [string, string])[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  name?: string
  label: string
  required?: boolean
}
export function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Ara ve seç…',
  label,
  disabled,
  required,
  name,
}: ComboProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const shown = options.filter(([id, label]) => id && norm(label).includes(norm(term)))
  const selected = (value && options.find(([id]) => id === value)?.[1]) || ''
  function close() {
    setOpen(false)
    setTerm(null)
    setActive(0)
  }
  function choose(id: string) {
    onChange(id)
    close()
  }
  function highlight(index: number) {
    setActive(index)
    document.getElementById(id + '-' + index)?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <Field id={id} label={label} required={required}>
      <div className="combobox">
        {name && <input type="hidden" name={name} value={value} />}
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={id + '-list'}
          aria-autocomplete="list"
          autoComplete="off"
          aria-activedescendant={open && shown[active] ? id + '-' + active : undefined}
          required={required}
          disabled={disabled}
          ref={input}
          value={term ?? selected}
          placeholder={placeholder}
          onFocus={(e) => {
            setOpen(true)
            e.target.select()
          }}
          onClick={() => setOpen(true)}
          onBlur={close}
          onChange={(e) => {
            setTerm(e.target.value)
            setOpen(true)
            setActive(0)
            if (value) onChange('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.stopPropagation()
              e.preventDefault()
              close()
            }
            if (e.key === 'Enter' && open) {
              e.preventDefault()
              if (shown[active]) choose(shown[active][0])
            }
            if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault()
              if (!open) {
                setOpen(true)
                return
              }
              if (shown.length)
                highlight((active + shown.length + (e.key === 'ArrowDown' ? 1 : -1)) % shown.length)
            }
          }}
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label={value ? 'Seçimi temizle' : 'Seçenekleri aç'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (value) {
              choose('')
              return
            }
            if (open) close()
            else {
              input.current?.focus()
              setOpen(true)
            }
          }}
        >
          <Icon name={value ? 'x' : 'chevron-down'} />
        </button>
        <div id={id + '-list'} role="listbox" aria-label={label} hidden={!open}>
          {!shown.length && <div className="muted">Sonuç bulunamadı</div>}
          {shown.map(([k, text], i) => (
            <div
              id={id + '-' + i}
              key={k}
              role="option"
              aria-selected={value === k}
              className={active === i ? 'focused' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => setActive(i)}
              onClick={() => choose(k)}
            >
              {text}
            </div>
          ))}
        </div>
      </div>
    </Field>
  )
}
