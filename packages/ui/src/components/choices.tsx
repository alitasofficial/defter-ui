import { useId, type ComponentProps } from 'react'
import { useDefter } from '../provider.js'
import { FieldFrame, useField, type Field, type Input } from './fields.js'
import { choiceMap, type ChoiceOption } from './MultiSelect.js'
import type { ControlSize } from './primitives.js'

export { MultiSelect, type ChoiceOption, type MultiSelectProps } from './MultiSelect.js'

export type RadioGroupProps = Omit<ComponentProps<typeof Field>, 'children'> &
  Pick<
    ComponentProps<'input'>,
    | 'ref'
    | 'form'
    | 'autoFocus'
    | 'disabled'
    | 'readOnly'
    | 'aria-label'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'aria-invalid'
    | 'onBlur'
    | 'onFocus'
    | 'onInvalid'
  > & {
    name: string
    options: readonly ChoiceOption[]
    value?: string | number | null
    defaultValue?: string | number
    onChange?: (value: string) => void
    orientation?: 'horizontal' | 'vertical'
    size?: ControlSize
    className?: string
  }

export function RadioGroup({
  name,
  options,
  value,
  defaultValue,
  onChange,
  orientation = 'vertical',
  disabled,
  readOnly,
  ref,
  autoFocus,
  form,
  className = '',
  size,
  onBlur,
  onFocus,
  onInvalid,
  ...props
}: RadioGroupProps) {
  const { defaults } = useDefter()
  const { field, control } = useField(props, props)
  const items = [...choiceMap(options).values()]
  const first = Math.max(
    0,
    items.findIndex((item) => !item.disabled),
  )
  const group = useId()
  // Native radios supply arrow navigation, grouping, submission and reset. The
  // group's label is a legend, not a second clickable label for the first item.
  return (
    <FieldFrame {...field} label={undefined}>
      <fieldset
        className={'df-radios ' + className}
        data-size={size ?? defaults.Input?.size ?? 'default'}
        data-orientation={orientation}
        role="radiogroup"
        aria-orientation={orientation}
        aria-required={control.required}
        aria-readonly={readOnly}
        aria-disabled={disabled}
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={control['aria-describedby']}
        aria-invalid={control['aria-invalid']}
        disabled={disabled}
        form={form}
      >
        {field.label && (
          <legend>
            {field.label}
            {control.required && (
              <span className="required" aria-hidden="true">
                {' '}
                *
              </span>
            )}
          </legend>
        )}
        <div>
          {items.map((item, index) => (
            <label key={item.value}>
              <input
                {...control}
                id={index === first ? control.id : group + '-' + index}
                ref={index === first ? ref : undefined}
                autoFocus={autoFocus && index === first}
                name={name}
                type="radio"
                value={item.value}
                form={form}
                disabled={disabled || item.disabled}
                readOnly={readOnly}
                checked={
                  value === undefined ? undefined : value !== null && String(value) === item.value
                }
                defaultChecked={
                  value === undefined && defaultValue !== undefined
                    ? String(defaultValue) === item.value
                    : undefined
                }
                onClick={(event) => {
                  if (readOnly) event.preventDefault()
                }}
                onKeyDown={(event) => {
                  if (readOnly && (event.key.startsWith('Arrow') || event.key === ' '))
                    event.preventDefault()
                }}
                onChange={() => {
                  if (!readOnly) onChange?.(item.value)
                }}
                onBlur={onBlur}
                onFocus={onFocus}
                onInvalid={onInvalid}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </FieldFrame>
  )
}

export type SwitchProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'role' | 'size' | 'children' | 'aria-checked'
> & { size?: ControlSize }

export function Switch({
  label,
  hint,
  error,
  fieldWidth,
  full,
  required,
  id,
  size,
  onClick,
  onChange,
  readOnly,
  ...props
}: SwitchProps) {
  const { defaults } = useDefter()
  const { field, control } = useField({ label, hint, error, fieldWidth, full, required, id }, props)
  return (
    <FieldFrame {...field} label={undefined} inline>
      <label className="df-switch" data-size={size ?? defaults.Input?.size ?? 'default'}>
        <input
          {...props}
          {...control}
          type="checkbox"
          role="switch"
          readOnly={readOnly}
          aria-readonly={readOnly}
          onClick={(event) => {
            // HTML readonly alone does not prevent checkbox activation.
            if (readOnly) event.preventDefault()
            onClick?.(event)
          }}
          onChange={readOnly ? undefined : onChange}
        />
        {label && (
          <span>
            {label}
            {control.required && (
              <span className="required" aria-hidden="true">
                {' '}
                *
              </span>
            )}
          </span>
        )}
      </label>
    </FieldFrame>
  )
}
