import { Link } from './Link'
import type { ComponentProps, ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

type Appearance = {
  variant?: 'default' | 'primary' | 'danger' | 'ghost'
  size?: 'small' | 'default' | 'large'
  icon?: IconName
  loading?: boolean
}
export type ButtonProps = ComponentProps<'button'> &
  Omit<Appearance, 'variant'> & {
    variant?: Appearance['variant'] | 'link' | 'plain'
  }

export function Button({
  variant = 'default',
  size = 'default',
  icon,
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={
        variant === 'plain'
          ? className
          : variant === 'link'
            ? `link ${className}`
            : `btn ${variant} ${size} ${className}`
      }
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Icon name="loader-circle" className="spin" size={14} />
      ) : (
        icon && <Icon name={icon} size={14} />
      )}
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
    <Link className={`btn ${variant} ${size} ${className}`} {...props}>
      {icon && <Icon name={icon} size={14} />}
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
        size={16}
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

type Tab = { value: string; label: ReactNode; icon?: IconName; disabled?: boolean }
export function Tabs({
  value,
  onChange,
  items,
  label,
}: {
  value: string
  onChange: (value: string) => void
  items: Tab[]
  label: string
}) {
  return (
    <div
      className="module-tabs"
      role="group"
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
      {items.map((t) => (
        <button
          type="button"
          key={t.value}
          disabled={t.disabled}
          aria-pressed={t.value === value}
          onClick={() => onChange(t.value)}
        >
          {t.icon && <Icon name={t.icon} size={14} />}
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Pagination({
  page,
  total,
  size,
  onChange,
}: {
  page: number
  total: number
  size: number
  onChange: (page: number) => void
}) {
  const last = Math.max(1, Math.ceil(total / size))
  return (
    <nav className="pagination actions" aria-label="Sayfalama">
      <span aria-live="polite" className="small-text muted">
        {total ? (page - 1) * size + 1 : 0}–{Math.min(page * size, total)} / {total}
      </span>
      <Button
        size="small"
        icon="chevron-left"
        aria-label="Önceki sayfa"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      />
      <Button
        size="small"
        icon="chevron-right"
        aria-label="Sonraki sayfa"
        disabled={page >= last}
        onClick={() => onChange(page + 1)}
      />
    </nav>
  )
}
