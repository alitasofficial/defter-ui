import {
  cloneElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefCallback,
} from 'react'
import { belongsToLayer, portal, PortalOwner } from './Portal.js'

export type Placement =
  'top' | 'bottom' | 'left' | 'right' | 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'
type Target = ReactElement<HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }>
interface AnchorProps {
  placement?: Placement
  disabled?: boolean
  portalTarget?: Element | null
}
export interface PopoverProps extends AnchorProps {
  target: Target
  label: string
  children: ReactNode | ((close: () => void) => ReactNode)
  opened?: boolean
  defaultOpened?: boolean
  onChange?: (opened: boolean) => void
  returnFocus?: boolean
}
export interface TooltipProps extends AnchorProps {
  children: Target
  label: string
  openDelay?: number
}

function useAnchor(ref: Ref<HTMLElement> | undefined) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const attach = useCallback<RefCallback<HTMLElement>>(
    (node) => {
      setAnchor(node)
      if (typeof ref === 'function') {
        const dispose = ref(node)
        return () => {
          setAnchor(null)
          if (dispose) dispose()
          else ref(null)
        }
      }
      if (ref) ref.current = node
    },
    [ref],
  )
  return { anchor, attach }
}

function position(target: HTMLElement, panel: HTMLElement, placement: Placement) {
  const a = target.getBoundingClientRect()
  const doc = target.ownerDocument.documentElement
  const width = doc.clientWidth,
    height = doc.clientHeight,
    margin = 6,
    gap = 6
  const [edge, alignment] = placement.split('-')
  const horizontal = edge === 'left' || edge === 'right'
  const before = horizontal ? a.left : a.top
  const after = horizontal ? width - a.right : height - a.bottom
  const extent = horizontal ? panel.offsetWidth : panel.offsetHeight
  const preferBefore = edge === 'top' || edge === 'left'
  const reverse = preferBefore
    ? before < extent + gap + margin && after > before
    : after < extent + gap + margin && before > after
  const leading = reverse ? !preferBefore : preferBefore
  const room = (leading ? before : after) - margin - gap
  const limit = horizontal ? height - 2 * margin : Math.max(40, room)
  panel.style.maxHeight = limit + 'px'
  const w = panel.offsetWidth,
    h = panel.offsetHeight
  let x = alignment === 'start' ? a.left : alignment === 'end' ? a.right - w : a.left + (a.width - w) / 2
  let y = leading ? a.top - gap - h : a.bottom + gap
  if (horizontal) {
    x = leading ? a.left - gap - w : a.right + gap
    y = a.top + (a.height - h) / 2
  }
  panel.style.left = Math.max(margin, Math.min(width - w - margin, x)) + 'px'
  panel.style.top = Math.max(margin, Math.min(height - h - margin, y)) + 'px'
}
function usePosition(target: HTMLElement | null, open: boolean, placement: Placement) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = panel.current
    if (!target || !open || !node) return
    const place = () => position(target, node, placement)
    place()
    const resize = new ResizeObserver(place)
    resize.observe(target)
    resize.observe(node)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [target, open, placement])
  return panel
}

function parentOf(target: HTMLElement) {
  return target.closest('[data-defter-layer],dialog') ?? target.ownerDocument.body
}

export function Popover({
  target,
  label,
  children,
  opened,
  defaultOpened = false,
  onChange,
  placement = 'bottom-start',
  portalTarget,
  disabled,
  returnFocus = true,
}: PopoverProps) {
  const id = useId()
  const { anchor, attach } = useAnchor(target.props.ref)
  const [local, setLocal] = useState(defaultOpened)
  const open = !!anchor && !disabled && (opened ?? local)
  const panel = usePosition(anchor, open, placement)
  const update = useCallback(
    (next: boolean) => {
      if (opened === undefined) setLocal(next)
      onChange?.(next)
    },
    [opened, onChange],
  )
  useLayoutEffect(() => {
    const node = panel.current
    if (!open || !node || !anchor) return
    const first = node.querySelector<HTMLElement>(
      '[data-focus],input:not([disabled],[type=hidden]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),a[href],[tabindex="0"]',
    )
    ;(first ?? node).focus({ preventScroll: true })
    return () => {
      const active = anchor.ownerDocument.activeElement
      if (
        returnFocus &&
        anchor.isConnected &&
        (node.contains(active) || active === anchor.ownerDocument.body)
      ) {
        anchor.focus({ preventScroll: true })
      }
    }
  }, [anchor, panel, open, returnFocus])
  useEffect(() => {
    if (!open || !anchor) return
    function outside(e: Event) {
      if (
        e.target instanceof Node &&
        !anchor?.contains(e.target) &&
        !panel.current?.contains(e.target) &&
        !belongsToLayer(e.target, id)
      )
        update(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [anchor, id, open, panel, update])
  function escape(e: React.KeyboardEvent) {
    if (e.key !== 'Escape' || !open || e.defaultPrevented) return
    // Keyboard events from a child portal bubble through the React tree.
    if (e.target instanceof Node && !e.currentTarget.contains(e.target)) return
    e.preventDefault()
    e.stopPropagation()
    update(false)
  }
  return (
    <>
      {cloneElement(target, {
        ref: attach,
        'aria-expanded': open,
        'aria-controls': open ? id : undefined,
        'aria-haspopup': 'dialog',
        'aria-disabled': disabled || target.props['aria-disabled'],
        onClick(e) {
          target.props.onClick?.(e)
          if (!disabled && !e.defaultPrevented) update(!open)
        },
        onKeyDown(e) {
          target.props.onKeyDown?.(e)
          escape(e)
        },
      })}
      {open &&
        portal(
          <div
            id={id}
            role="dialog"
            aria-label={label}
            className="du-popover"
            data-defter-layer=""
            tabIndex={-1}
            ref={panel}
            onKeyDown={escape}
          >
            <PortalOwner id={id}>
              {typeof children === 'function' ? children(() => update(false)) : children}
            </PortalOwner>
          </div>,
          portalTarget ?? parentOf(anchor),
        )}
    </>
  )
}

export function Tooltip({
  children,
  label,
  openDelay = 350,
  disabled,
  placement = 'top',
  portalTarget,
}: TooltipProps) {
  const id = useId()
  const { anchor, attach } = useAnchor(children.props.ref)
  const [visible, setVisible] = useState(false)
  const open = !!anchor && visible && !disabled
  const panel = usePosition(anchor, open, placement)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const focused = useRef(false)
  const hovered = useRef(false)
  const hide = useCallback(() => {
    clearTimeout(timer.current)
    setVisible(false)
  }, [])
  function enter() {
    hovered.current = true
    clearTimeout(timer.current)
    if (!disabled) timer.current = setTimeout(() => setVisible(true), openDelay)
  }
  function leave() {
    hovered.current = false
    clearTimeout(timer.current)
    if (!focused.current) timer.current = setTimeout(hide, 120)
  }
  useEffect(() => {
    if (disabled) hide()
    return () => clearTimeout(timer.current)
  }, [hide, disabled])
  useEffect(() => {
    if (!open) return
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        hide()
      }
    }
    document.addEventListener('keydown', escape, true)
    return () => document.removeEventListener('keydown', escape, true)
  }, [open, hide])
  return (
    <>
      {cloneElement(children, {
        ref: attach,
        'aria-describedby':
          [children.props['aria-describedby'], open ? id : null].filter(Boolean).join(' ') || undefined,
        onFocus: (e) => {
          children.props.onFocus?.(e)
          focused.current = true
          clearTimeout(timer.current)
          if (!disabled) setVisible(true)
        },
        onBlur: (e) => {
          children.props.onBlur?.(e)
          focused.current = false
          if (!hovered.current) hide()
        },
        onPointerEnter: (e) => {
          children.props.onPointerEnter?.(e)
          if (e.pointerType !== 'touch') enter()
        },
        onPointerLeave: (e) => {
          children.props.onPointerLeave?.(e)
          leave()
        },
      })}
      {open &&
        portal(
          <div
            id={id}
            className="du-tooltip"
            ref={panel}
            role="tooltip"
            onPointerEnter={enter}
            onPointerLeave={leave}
          >
            {label}
          </div>,
          portalTarget ?? parentOf(anchor),
        )}
    </>
  )
}
