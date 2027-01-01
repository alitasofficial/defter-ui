import type { ToastOptions } from '../hooks/useToastQueue.js'
import { Link } from './Link.js'
import { useSyncExternalStore, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useDefter } from '../provider.js'
import { portal, useClient, useDialog } from './Portal.js'
import type { RefObject } from 'react'
import { Button } from './primitives.js'
import { Icon, type IconName } from './Icon.js'

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide: explicitWide,
  returnFocusRef,
}: {
  open: boolean
  title: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  returnFocusRef?: RefObject<HTMLElement | null>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const { defaults, t } = useDefter()
  const wide = explicitWide ?? defaults.Modal?.wide ?? false
  const visible = useClient() && open
  useDialog(
    ref,
    visible,
    '[data-focus],input:not([type=hidden],[type=checkbox],[disabled]),textarea',
    returnFocusRef,
  )
  if (!visible) return null
  return portal(
    <dialog
      className={wide ? 'wide-dialog' : ''}
      ref={ref}
      aria-labelledby={heading}
      onCancel={(e) => {
        e.stopPropagation()
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const r = e.currentTarget.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          onClose()
      }}
    >
      <div className="panel-head modal-head">
        <h2 id={heading}>{title}</h2>
        <Button
          variant="ghost"
          icon="x"
          size="small"
          aria-label={t('common.close', 'Kapat')}
          onClick={onClose}
        />
      </div>
      <div className="panel-body modal-body">{children}</div>
      {footer && <div className="panel-foot modal-foot">{footer}</div>}
    </dialog>,
    document.body,
  )
}

// A toast belongs to the active native dialog while the rest of the page is inert.
// If the same action closes the dialog, move the toast back to the document.
function watchDialogs(notify: () => void) {
  const observer = new MutationObserver(notify)
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ['open'],
    childList: true,
    subtree: true,
  })
  return () => observer.disconnect()
}
const toastHost = () => Array.from(document.querySelectorAll('dialog[open]')).at(-1) ?? document.body

export function Toast({
  children,
  onClose,
  duration: explicitDuration,
  priority,
}: ToastOptions & {
  children: ReactNode
  onClose: () => void
}) {
  const { defaults, t } = useDefter()
  const duration = priority === 'critical' ? 0 : (explicitDuration ?? defaults.Toast?.duration ?? 3200)
  const host = useSyncExternalStore(watchDialogs, toastHost, () => null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])
  useEffect(() => {
    if (!duration) return
    const timer = window.setTimeout(() => close.current(), duration)
    return () => window.clearTimeout(timer)
  }, [children, duration])
  if (!host) return null
  return portal(
    <div role={priority === 'critical' ? 'alert' : 'status'} className="toast">
      {children}
      <button type="button" aria-label={t('toast.close', 'Bildirimi kapat')} onClick={onClose}>
        <Icon name="x" />
      </button>
    </div>,
    host,
  )
}

export type MenuItem = {
  label: string
  icon?: IconName
  checked?: boolean
  href?: string
  action?: () => void
  divider?: boolean
  disabled?: boolean
  danger?: boolean
}
export function Dropdown({
  items,
  label,
  icon,
  align = 'right',
  children,
  className = 'btn',
}: {
  label: string
  items: MenuItem[]
  icon?: IconName
  align?: 'left' | 'right'
  children?: ReactNode
  className?: string
}) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{
    left: number
    top?: number
    bottom?: number
    maxHeight: number
  } | null>(null)
  function open(focus = false) {
    const r = trigger.current!.getBoundingClientRect()
    const left = Math.max(6, Math.min(innerWidth - 236, align === 'left' ? r.left : r.right - 230))
    const up = innerHeight - r.bottom < 240 && r.top > innerHeight / 2
    setPosition({
      left,
      ...(up ? { bottom: innerHeight - r.top + 3 } : { top: r.bottom + 2 }),
      maxHeight: (up ? r.top : innerHeight - r.bottom) - 9,
    })
    if (focus)
      requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('a,button:enabled')?.focus())
  }
  useEffect(() => {
    if (!position) return
    const close = () => setPosition(null)
    const outside = (e: Event) => {
      if (!(e.target instanceof Node)) return close()
      if (trigger.current?.contains(e.target as Node) || panel.current?.contains(e.target as Node))
        return
      close()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault()
        close()
        trigger.current?.focus()
      }
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', outside, true)
    return () => {
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', outside, true)
    }
  }, [position])
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={className + (position ? ' is-open' : '')}
        aria-label={label}
        aria-controls={position ? id : undefined}
        aria-expanded={!!position}
        onClick={(e) => (position ? setPosition(null) : open(e.detail === 0))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            open(true)
          }
        }}
      >
        {children ?? (
          <>
            {icon && <Icon name={icon} />}
            {label}
            <Icon name="chevron-down" size={12} />
          </>
        )}
      </button>
      {position &&
        portal(
          <div
            id={id}
            className="popover"
            style={{ ...position, width: 230 }}
            ref={panel}
            onKeyDown={(e) => {
              if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
              e.preventDefault()
              const buttons = Array.from(
                e.currentTarget.querySelectorAll<HTMLElement>('a,button:enabled'),
              )
              const index = buttons.indexOf(e.target as HTMLElement)
              const next =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? buttons.length - 1
                    : (index + buttons.length + (e.key === 'ArrowDown' ? 1 : -1)) % buttons.length
              buttons[next]?.focus()
            }}
          >
            {items.map(({ label, icon, href, action, divider, disabled, danger, checked }, i) => {
              const content = (
                <>
                  {icon && <Icon name={icon} />}
                  {label}
                  {checked && <Icon className="menu-check" name="check" size="small" />}
                </>
              )
              function select() {
                setPosition(null)
                trigger.current?.focus()
                action?.()
              }
              return (
                <div key={i}>
                  {divider && <hr />}
                  {href && !disabled ? (
                    <Link href={href} onClick={select}>
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={checked}
                      disabled={disabled}
                      className={danger ? 'red' : ''}
                      onClick={select}
                    >
                      {content}
                    </button>
                  )}
                </div>
              )
            })}
          </div>,
          trigger.current?.closest('[data-defter-layer],dialog') || document.body,
        )}
    </>
  )
}
