import { useDefter } from '../provider.js'
import { Link } from './Link.js'
import { useId, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon.js'
import { Select } from './fields.js'

export type ControlSize = 'small' | 'default' | 'large'

type Appearance = {
  variant?: 'default' | 'primary' | 'danger' | 'ghost'
  size?: ControlSize
  icon?: IconName | ReactElement
  loading?: boolean
}
export type ButtonProps = ComponentProps<'button'> &
  Omit<Appearance, 'variant'> & {
    variant?: Appearance['variant'] | 'link' | 'plain'
  }

function actionIcon(icon: Appearance['icon']) {
  if (!icon) return null
  if (typeof icon === 'string') return <Icon name={icon} size="small" />
  return (
    <span data-defter-slot="button-icon" aria-hidden="true">
      {icon}
    </span>
  )
}

function iconOnly(hasIcon: boolean, children: ReactNode) {
  return hasIcon && (children == null || typeof children === 'boolean' || children === '')
    ? true
    : undefined
}

export function Button({
  variant: explicitVariant,
  size: explicitSize,
  icon,
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const { defaults } = useDefter()
  const variant = explicitVariant ?? defaults.Button?.variant ?? 'default'
  const size = explicitSize ?? defaults.Button?.size
  const inline = variant === 'link' || variant === 'plain'
  return (
    <button
      type={type}
      data-size={inline ? size : undefined}
      data-icon-only={iconOnly((!inline || !!size) && (!!icon || loading), children)}
      className={
        variant === 'plain'
          ? className
          : variant === 'link'
            ? `link ${className}`
            : `btn ${variant} ${size ?? 'default'} ${className}`
      }
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Icon name="loader-circle" className="spin" size="small" /> : actionIcon(icon)}
      {children}
    </button>
  )
}
export function LinkButton({
  variant = 'default',
  size = 'default',
  icon,
  className = '',
  children,
  ...props
}: ComponentProps<'a'> & Omit<Appearance, 'loading'>) {
  return (
    <Link
      className={`btn ${variant} ${size} ${className}`}
      data-icon-only={iconOnly(!!icon, children)}
      {...props}
    >
      {actionIcon(icon)}
      {children}
    </Link>
  )
}

export type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral' | 'purple'
export function Badge({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={'badge ' + tone}>{children}</span>
}

type CardProps = Omit<ComponentProps<'section'>, 'title'> & {
  title?: ReactNode
  extra?: ReactNode
  footer?: ReactNode
  padded?: boolean
}
export function Card({
  title,
  extra,
  children,
  footer,
  padded = true,
  className = '',
  ...props
}: CardProps) {
  return (
    <section className={'panel ' + className} {...props}>
      {(title != null || extra != null) && (
        <div className="panel-head">
          {title}
          {extra}
        </div>
      )}
      {padded && children != null ? <div className="panel-body">{children}</div> : children}
      {footer != null && <div className="panel-foot">{footer}</div>}
    </section>
  )
}
export function StatCard({ label, value, href }: { label: ReactNode; value: ReactNode; href?: string }) {
  const content = (
    <>
      <span className="panel-head stat-title">{label}</span>
      <strong>{value}</strong>
    </>
  )
  return href ? (
    <Link className="stat panel" href={href}>
      {content}
    </Link>
  ) : (
    <div className="stat panel">{content}</div>
  )
}

export function InfoGrid({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="info-grid">
      {items
        .filter(([, v]) => v !== '' && v != null && v !== false)
        .map(([k, v], i) => (
          <div key={k + i}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  icon?: IconName
}) {
  return (
    <div className="empty">
      {icon && <Icon name={icon} size={24} />}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export function Alert({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger'
  children: ReactNode
}) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={'alert ' + tone}>
      <Icon
        name={tone === 'info' ? 'info' : tone === 'success' ? 'circle-check' : 'circle-alert'}
        size="default"
      />
      <div>{children}</div>
    </div>
  )
}

export function PageHeader({ title, actions }: { title: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      {actions && <div className="actions">{actions}</div>}
    </div>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="crumb" aria-label="Gezinme yolu">
      {items.map(({ label, href }, i) => (
        <span className="crumb-item" key={i}>
          {i > 0 && <Icon name="chevron-right" size={12} />}
          {href ? (
            <Link href={href}>{label}</Link>
          ) : (
            <span aria-current="page" title={label}>
              {label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}

export type Tab = {
  value: string
  label: ReactNode
  icon?: IconName
  disabled?: boolean
  panel?: ReactNode
}
export function Tabs({
  value,
  onChange,
  items,
  label,
}: {
  value: string
  onChange: (value: string) => void
  items: readonly Tab[]
  label: string
}) {
  const group = useId()
  const linked = items.some((item) => Object.hasOwn(item, 'panel'))
  const entry =
    items.find((item) => item.value === value && !item.disabled) ?? items.find((item) => !item.disabled)
  return (
    <>
      <div
        className="module-tabs"
        role={linked ? 'tablist' : 'group'}
        aria-label={label}
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
          const buttons = Array.from(
            event.currentTarget.querySelectorAll('button:not(:disabled)'),
          ) as HTMLButtonElement[]
          const current = buttons.indexOf(event.target as HTMLButtonElement)
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? buttons.length - 1
                : (current + buttons.length + (event.key === 'ArrowRight' ? 1 : -1)) % buttons.length
          event.preventDefault()
          buttons[next]?.focus()
          buttons[next]?.click()
        }}
      >
        {items.map((t, i) => (
          <button
            type="button"
            key={t.value}
            role={linked ? 'tab' : undefined}
            id={linked ? group + '-tab-' + i : undefined}
            aria-controls={linked ? group + '-panel-' + i : undefined}
            aria-selected={linked ? t.value === value : undefined}
            tabIndex={linked ? (entry === t ? 0 : -1) : undefined}
            disabled={t.disabled}
            aria-pressed={!linked ? t.value === value : undefined}
            onClick={() => onChange(t.value)}
          >
            {t.icon && <Icon name={t.icon} size="small" />}
            {t.label}
          </button>
        ))}
      </div>
      {linked &&
        items.map((item, i) => (
          <div
            role="tabpanel"
            key={item.value}
            id={group + '-panel-' + i}
            aria-labelledby={group + '-tab-' + i}
            tabIndex={0}
            hidden={value !== item.value}
          >
            {item.panel}
          </div>
        ))}
    </>
  )
}

export type PageSize = number | 'all'

export function pageBounds(page: number, size: PageSize, total: number) {
  const limit = size === 'all' ? Math.max(1, total) : Math.max(1, size)
  const last = Math.max(1, Math.ceil(total / limit))
  const current = Math.max(1, Math.min(page, last))
  const start = (current - 1) * limit
  return { current, last, start, end: Math.min(start + limit, total) }
}

export const defaultPageSizes = [25, 50, 100]

export function Pagination({
  page,
  total,
  size = 25,
  onChange,
  onSizeChange,
  sizes = defaultPageSizes,
}: {
  page: number
  total: number
  size?: PageSize
  onChange: (page: number) => void
  onSizeChange?: (size: PageSize) => void
  sizes?: readonly number[]
}) {
  const { t } = useDefter()
  const { current, last, start, end } = pageBounds(page, size, total)
  return (
    <nav className="pagination actions" aria-label={t('pagination.label', 'Sayfalama')}>
      {onSizeChange && (
        <Select
          size="small"
          aria-label={t('pagination.size', 'Sayfa başına kayıt')}
          value={size}
          options={[...sizes, ['all', t('pagination.all', 'Tümü')]]}
          onChange={(e) => onSizeChange(e.target.value === 'all' ? 'all' : Number(e.target.value))}
        />
      )}
      <span aria-live="polite" className="small-text muted">
        {total ? start + 1 : 0}–{end} / {total}
      </span>
      <Button
        size="small"
        icon="chevron-left"
        aria-label={t('pagination.previous', 'Önceki sayfa')}
        disabled={current <= 1}
        onClick={() => onChange(current - 1)}
      />
      <Button
        size="small"
        icon="chevron-right"
        aria-label={t('pagination.next', 'Sonraki sayfa')}
        disabled={current >= last}
        onClick={() => onChange(current + 1)}
      />
    </nav>
  )
}
