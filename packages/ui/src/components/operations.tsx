import { useId, type ComponentProps, type ReactNode } from 'react'
import { useDefter } from '../provider.js'
import { Form, Stack } from '../layouts/Layout.js'
import { Field, Input } from './fields.js'
import { Icon, type IconName } from './Icon.js'
import { Dropdown, Modal, type MenuItem } from './overlays.js'
import { Button, type ControlSize } from './primitives.js'

export { EditableRows, type EditableRowContext, type EditableRowsProps } from './EditableRows.js'

type SubmitHandler = NonNullable<ComponentProps<'form'>['onSubmit']>

export interface FilterBarProps {
  label: string
  children: ReactNode
  onApply: SubmitHandler
  onReset?: () => void
  applyLabel?: string
  resetLabel?: string
  loading?: boolean
}

export function FilterBar({
  label,
  children,
  onApply,
  onReset,
  applyLabel,
  resetLabel,
  loading,
}: FilterBarProps) {
  const { t } = useDefter()
  return (
    <Form
      className="filters ui-filter-bar"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        if (!loading) onApply(event)
      }}
      onReset={onReset}
    >
      {children}
      <Stack variant="actions">
        <Button type="submit" icon="list-filter" variant="primary" loading={loading}>
          {applyLabel ?? t('common.apply', 'Uygula')}
        </Button>
        {onReset && (
          <Button type="reset" disabled={loading}>
            {resetLabel ?? t('common.clear', 'Temizle')}
          </Button>
        )}
      </Stack>
    </Form>
  )
}

type DialogProps = {
  open: boolean
  title: ReactNode
  children: ReactNode
  onClose: () => void
  cancelLabel?: string
  loading?: boolean
}

export interface FormDialogProps extends DialogProps {
  onSubmit: SubmitHandler
  submitLabel?: string
  wide?: boolean
}

export function FormDialog({
  open,
  title,
  children,
  onClose,
  onSubmit,
  submitLabel,
  cancelLabel,
  loading,
  wide,
}: FormDialogProps) {
  const { t } = useDefter()
  const id = useId()
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      wide={wide}
      footer={
        <>
          <Button onClick={onClose}>{cancelLabel ?? t('common.cancel', 'Vazgeç')}</Button>
          <Button form={id} type="submit" variant="primary" loading={loading}>
            {submitLabel ?? t('common.save', 'Kaydet')}
          </Button>
        </>
      }
    >
      <Form
        id={id}
        layout="vertical"
        onSubmit={(event) => {
          event.preventDefault()
          // React events can reach a parent form across the dialog portal.
          event.stopPropagation()
          if (!loading) onSubmit(event)
        }}
      >
        {children}
      </Form>
    </Modal>
  )
}

export interface ConfirmDialogProps extends DialogProps {
  onConfirm: () => void
  confirmLabel?: string
  danger?: boolean
}

export function ConfirmDialog({
  open,
  title,
  children,
  onClose,
  onConfirm,
  confirmLabel,
  cancelLabel,
  danger,
  loading,
}: ConfirmDialogProps) {
  const { t } = useDefter()
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button data-focus onClick={onClose}>
            {cancelLabel ?? t('common.cancel', 'Vazgeç')}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel ?? t('common.confirm', 'Onayla')}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  )
}

export type FieldWithActionProps = Omit<ComponentProps<typeof Input>, 'children'> & {
  label: ReactNode
  action: ReactNode
}

export function FieldWithAction({
  label,
  action,
  id,
  hint,
  error,
  required,
  full,
  ...input
}: FieldWithActionProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} full={full}>
      <Stack variant="fields">
        <Input {...input} />
        {action}
      </Stack>
    </Field>
  )
}

export interface SplitButtonProps {
  label: string
  menuLabel: string
  items: MenuItem[]
  onClick: () => void
  icon?: IconName
  variant?: 'default' | 'primary' | 'danger'
  size?: ControlSize
  disabled?: boolean
  loading?: boolean
}

export function SplitButton({
  label,
  menuLabel,
  items,
  onClick,
  icon,
  variant = 'primary',
  size = 'default',
  disabled,
  loading,
}: SplitButtonProps) {
  return (
    <div className="ui-split-button" role="group" aria-label={label}>
      <Button
        variant={variant}
        size={size}
        icon={icon}
        onClick={onClick}
        disabled={disabled}
        loading={loading}
      >
        {label}
      </Button>
      {disabled || loading || !items.length ? (
        <Button variant={variant} size={size} icon="chevron-down" aria-label={menuLabel} disabled />
      ) : (
        <Dropdown label={menuLabel} items={items} className={`btn ${variant} ${size}`}>
          <Icon name="chevron-down" size="small" />
        </Dropdown>
      )}
    </div>
  )
}

export interface SkeletonProps {
  label?: string
  lines?: number
}

export function Skeleton({ label, lines = 3 }: SkeletonProps) {
  const { t } = useDefter()
  const count = Number.isFinite(lines) ? Math.max(1, Math.floor(lines)) : 1
  return (
    <div role="status" aria-label={label ?? t('common.loading', 'Yükleniyor…')} className="ui-skeleton">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} aria-hidden="true" />
      ))}
    </div>
  )
}
