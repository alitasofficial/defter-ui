import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from 'react'
import { useDefter } from '../provider.js'
import { norm } from '../utils.js'
import { FieldFrame, useField, type Field, type Option } from './fields.js'
import { Icon } from './Icon.js'
import type { ControlSize } from './primitives.js'
import { useFormInput, VisuallyHidden } from './extras.js'

export type ChoiceOption = Option | { value: string | number; label: string; disabled?: boolean }
type Choice = { value: string; label: string; disabled?: boolean }

// Match native Select's string keys, including zero. Empty is reserved for no selection.
export function choiceMap(options: readonly ChoiceOption[]) {
  const map = new Map<string, Choice>()
  for (const option of options) {
    const { value, label, disabled } =
      typeof option !== 'object'
        ? { value: option, label: String(option), disabled: false }
        : 'value' in option
          ? option
          : { value: option[0], label: option[1], disabled: false }
    const key = String(value)
    if (key && !map.has(key)) map.set(key, { value: key, label, disabled })
  }
  return map
}

export type MultiSelectProps = Omit<ComponentProps<typeof Field>, 'children'> &
  Pick<
    ComponentProps<'input'>,
    | 'ref'
    | 'name'
    | 'form'
    | 'autoFocus'
    | 'disabled'
    | 'readOnly'
    | 'placeholder'
    | 'aria-label'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'aria-invalid'
    | 'onBlur'
    | 'onFocus'
    | 'onInvalid'
    | 'onKeyDown'
  > & {
    options: readonly ChoiceOption[]
    value?: readonly string[]
    defaultValue?: readonly string[]
    onChange?: (values: string[]) => void
    size?: ControlSize
    stretch?: boolean
    className?: string
  }

const pageSize = 40

function nextEnabled(items: Choice[], from: number, step: number) {
  for (let i = 0; i < items.length; i++) {
    from = (from + step + items.length) % items.length
    if (!items[from].disabled) return items[from].value
  }
  return undefined
}

export function MultiSelect({
  options,
  value,
  defaultValue,
  onChange,
  form,
  name,
  ref,
  size,
  stretch,
  disabled,
  readOnly,
  placeholder,
  className = '',
  onKeyDown,
  onFocus,
  onBlur,
  onInvalid,
  autoFocus,
  ...props
}: MultiSelectProps) {
  const { defaults, t } = useDefter()
  const { field, control } = useField(props, props)
  const list = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<readonly string[]>(defaultValue ?? [])
  const [term, setTerm] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [cursor, setCursor] = useState<{ key?: string; page?: number }>({})
  const input = useFormInput(ref, form, () => {
    setDraft(defaultValue ?? [])
    setTerm('')
    setExpanded(false)
    setCursor({})
  })
  const open = expanded && !disabled && !readOnly
  const byKey = useMemo(() => choiceMap(options), [options])
  const query = norm(term)
  const filter = open && !!query
  // Do not normalize every label while rendering a closed field or unfiltered list.
  const searchable = useMemo(() => {
    if (!open) return []
    return [...byKey.values()].map((item) => ({ ...item, search: filter ? norm(item.label) : '' }))
  }, [byKey, open, filter])
  const matches = useMemo(
    () => (query ? searchable.filter((item) => item.search.includes(query)) : searchable),
    [searchable, query],
  )
  // A temporarily missing option (e.g. while refreshing) must not erase a saved choice.
  const selected = new Set((value ?? draft).filter(Boolean))
  const keys = [...selected]
  // Only remember locks for the current selection. A present option is authoritative.
  const [locks, setLocks] = useState(() => new Set(keys.filter((key) => byKey.get(key)?.disabled)))
  function isLocked(key: string) {
    const option = byKey.get(key)
    return option ? !!option.disabled : locks.has(key)
  }
  const lockedKeys = keys.filter(isLocked)
  if (lockedKeys.length !== locks.size || lockedKeys.some((key) => !locks.has(key)))
    setLocks(new Set(lockedKeys))
  const removable = keys.filter((key) => !isLocked(key))
  const active =
    cursor.key !== undefined
      ? matches.findIndex((item) => item.value === cursor.key && !item.disabled)
      : query && cursor.page === undefined
        ? matches.findIndex((item) => !item.disabled)
        : -1
  const lastPage = Math.max(0, Math.ceil(matches.length / pageSize) - 1)
  const page = active < 0 ? Math.min(cursor.page ?? 0, lastPage) : Math.floor(active / pageSize)
  const start = page * pageSize
  const listId = control.id + '-list'
  const activeId = open && active >= 0 ? listId + '-' + active : undefined
  const selectedId = control.id + '-selection'
  const missing = control.required && !selected.size
  const selection = keys.map((key) => byKey.get(key)?.label ?? key).join(', ')

  useLayoutEffect(() => {
    // Required applies to the selection, never the transient, unnamed search text.
    input.current?.setCustomValidity(
      missing && term && !readOnly && !disabled ? t('multi.required', 'En az bir seçenek seçin.') : '',
    )
  }, [input, missing, term, readOnly, disabled, t])

  useEffect(() => {
    if (disabled || readOnly) close()
  }, [disabled, readOnly])

  useLayoutEffect(() => {
    const frame = input.current?.parentElement
    const popup = list.current?.parentElement
    if (!open || !frame || !popup) return
    const place = () => {
      const { top, bottom } = frame.getBoundingClientRect()
      const below = window.innerHeight - bottom
      popup.toggleAttribute('data-above', below < popup.offsetHeight && top > below)
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(frame)
    observer.observe(popup)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [input, open])

  useLayoutEffect(() => {
    const node = list.current
    if (!open || !node) return
    const option = node.querySelector<HTMLElement>('[data-active]')
    if (!option) node.scrollTop = 0
    else if (option.offsetTop < node.scrollTop) node.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > node.scrollTop + node.clientHeight)
      node.scrollTop = option.offsetTop + option.offsetHeight - node.clientHeight
  }, [open, activeId, page, query])

  function close() {
    setExpanded(false)
    setCursor({})
  }

  function commit(next: string[]) {
    if (disabled || readOnly || input.current?.matches(':disabled')) return
    if (value === undefined) setDraft(next)
    onChange?.(next)
  }

  function toggle(key: string) {
    if (isLocked(key)) return
    commit(selected.has(key) ? keys.filter((item) => item !== key) : [...keys, key])
  }

  function showPage(index: number) {
    const target = Math.min(lastPage, Math.max(0, index))
    const items = matches.slice(target * pageSize, (target + 1) * pageSize)
    setCursor({ page: target, key: items.find((item) => !item.disabled)?.value })
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented || readOnly || event.nativeEvent.isComposing) return
    const key = event.key
    if (key === 'Escape' && (open || term)) {
      event.preventDefault()
      event.stopPropagation()
      setTerm('')
      close()
    } else if (key === 'Backspace' && !term && removable.length && !event.repeat) {
      event.preventDefault()
      toggle(removable[removable.length - 1])
    } else if (key === 'Enter' && open) {
      event.preventDefault()
      if (active >= 0) toggle(matches[active].value)
      else close()
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault()
      if (open && event.altKey && key === 'ArrowUp') return close()
      setExpanded(true)
      const down = key === 'ArrowDown'
      const from = open && active >= 0 ? active : down ? start - 1 : start || matches.length
      setCursor({ key: nextEnabled(matches, from, down ? 1 : -1) })
    } else if (open && (key === 'PageDown' || key === 'PageUp')) {
      event.preventDefault()
      showPage(page + (key === 'PageDown' ? 1 : -1))
    } else if (
      open &&
      !term &&
      (key === 'Home' || key === 'End') &&
      !event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault()
      setCursor({ key: key === 'Home' ? nextEnabled(matches, -1, 1) : nextEnabled(matches, 0, -1) })
    }
  }

  const optionLabel =
    props['aria-label'] ??
    (typeof field.label === 'string' ? field.label : t('multi.options', 'Seçenekler'))
  return (
    <FieldFrame {...field}>
      <div
        className={'df-multi ' + className}
        data-stretch={stretch || undefined}
        data-size={size ?? defaults.Combobox?.size ?? 'default'}
      >
        {name &&
          keys.map((key) => (
            <input key={key} type="hidden" form={form} name={name} value={key} disabled={disabled} />
          ))}
        <div
          className="df-multi-frame"
          onMouseDown={(event) => {
            if (!disabled && !readOnly && event.target === event.currentTarget) {
              event.preventDefault()
              input.current?.focus()
              setExpanded(true)
            }
          }}
        >
          {keys.map((key) => {
            const item = byKey.get(key)
            const text = item?.label ?? key
            return (
              <span key={key} className="df-multi-chip">
                <span>{text}</span>
                {!readOnly && !isLocked(key) && (
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={t('multi.remove', 'Seçimi kaldır') + ': ' + text}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      input.current?.focus()
                      toggle(key)
                      if (!open) close()
                    }}
                  >
                    <Icon name="x" size="small" />
                  </button>
                )}
              </span>
            )
          })}
          <input
            {...control}
            type="text"
            ref={input}
            form={form}
            role="combobox"
            autoComplete="off"
            autoFocus={autoFocus}
            readOnly={readOnly}
            disabled={disabled}
            required={missing}
            aria-required={control.required}
            aria-label={props['aria-label']}
            aria-labelledby={props['aria-labelledby']}
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-describedby={
              [control['aria-describedby'], selected.size ? selectedId : null]
                .filter(Boolean)
                .join(' ') || undefined
            }
            placeholder={
              placeholder ??
              (selected.size
                ? ''
                : (defaults.Combobox?.placeholder ?? t('combo.placeholder', 'Ara ve seç…')))
            }
            value={term}
            onKeyDown={navigate}
            onInvalid={onInvalid}
            onFocus={(event) => {
              if (!readOnly) setExpanded(true)
              onFocus?.(event)
            }}
            onClick={() => !readOnly && setExpanded(true)}
            onBlur={(event) => {
              close()
              onBlur?.(event)
            }}
            onChange={(event) => {
              setTerm(event.target.value)
              setCursor({})
              setExpanded(true)
            }}
          />
          {!readOnly && removable.length > 0 && (
            <button
              type="button"
              disabled={disabled}
              aria-label={t('combo.clear', 'Seçimi temizle')}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                input.current?.focus()
                commit(lockedKeys)
                setTerm('')
                close()
              }}
            >
              <Icon name="x" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || readOnly}
            aria-controls={listId}
            aria-label={open ? t('common.close', 'Kapat') : t('combo.open', 'Seçenekleri aç')}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              input.current?.focus()
              if (open) close()
              else setExpanded(true)
            }}
          >
            <Icon name={open ? 'chevron-up' : 'chevron-down'} />
          </button>
        </div>
        <VisuallyHidden id={selectedId} role="status">
          {t('multi.selected', 'Seçilenler')}: {selection || '0'}
        </VisuallyHidden>
        <div className="df-multi-popup" hidden={!open} onMouseDown={(event) => event.preventDefault()}>
          <div
            id={listId}
            role="listbox"
            ref={list}
            aria-multiselectable="true"
            aria-label={optionLabel}
            aria-labelledby={props['aria-labelledby']}
          >
            {open &&
              matches.slice(start, start + pageSize).map((item, index) => (
                <div
                  id={listId + '-' + (start + index)}
                  key={item.value}
                  role="option"
                  aria-selected={selected.has(item.value)}
                  aria-disabled={item.disabled}
                  aria-posinset={start + index + 1}
                  aria-setsize={matches.length}
                  data-active={active === start + index || undefined}
                  onPointerMove={(event) => {
                    if (!item.disabled && event.pointerType === 'mouse' && active !== start + index)
                      setCursor({ key: item.value })
                  }}
                  onClick={() => toggle(item.value)}
                >
                  <span>{item.label}</span>
                  {selected.has(item.value) && <Icon name="check" size="small" />}
                </div>
              ))}
          </div>
          {!matches.length && (
            <div className="df-multi-empty" role="status">
              {t('combo.empty', 'Sonuç bulunamadı')}
            </div>
          )}
          {lastPage > 0 && (
            <div className="df-multi-pages">
              <button
                type="button"
                tabIndex={-1}
                disabled={!page}
                aria-label={t('pagination.previous', 'Önceki sayfa')}
                onClick={() => showPage(page - 1)}
              >
                <Icon name="chevron-left" />
              </button>
              <span aria-live="polite">
                {start + 1}–{Math.min(matches.length, start + pageSize)} / {matches.length}
              </span>
              <button
                type="button"
                tabIndex={-1}
                disabled={page === lastPage}
                aria-label={t('pagination.next', 'Sonraki sayfa')}
                onClick={() => showPage(page + 1)}
              >
                <Icon name="chevron-right" />
              </button>
            </div>
          )}
        </div>
      </div>
    </FieldFrame>
  )
}
