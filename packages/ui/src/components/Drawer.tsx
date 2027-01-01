import { useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { portal, useDialog } from './Portal.js'
import { useDefter } from '../provider.js'
import type { RefObject } from 'react'
import { Button } from './primitives.js'

type Edge = 'left' | 'right' | 'bottom'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
  side?: Edge
  returnFocusRef?: RefObject<HTMLElement | null>
}

type Drag = {
  pointer: number
  start: number
  size: number
  last: number
  time: number
  velocity: number
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'right',
  returnFocusRef,
}: DrawerProps) {
  const { t } = useDefter()
  const heading = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const drag = useRef<Drag | null>(null)
  const [edge, setEdge] = useState<Edge | null>(null)
  const mounted = edge !== null

  useLayoutEffect(() => {
    if (open) {
      const mobile = window.matchMedia('(max-width: 820px)')
      const sync = () => setEdge(mobile.matches ? 'bottom' : side)
      sync()
      mobile.addEventListener('change', sync)
      return () => mobile.removeEventListener('change', sync)
    }

    // Keep the native modal (and the page scroll lock) until the exit transition ends.
    const dialog = ref.current
    if (!dialog) return
    let cancelled = false
    const motions = dialog.getAnimations().map((animation) => animation.finished)
    void Promise.allSettled(motions).then(() => {
      if (cancelled) return
      dialog.close()
      setEdge(null)
    })
    return () => {
      cancelled = true
    }
  }, [open, side])

  useDialog(ref, mounted, '[data-focus]', returnFocusRef)

  function resetDrag() {
    drag.current = null
    const dialog = ref.current
    if (!dialog) return
    delete dialog.dataset.dragging
    dialog.style.removeProperty('transform')
    dialog.style.removeProperty('--drawer-dim')
  }

  useLayoutEffect(() => resetDrag, [edge, open])

  if (!mounted) return null

  // Positive movement is always towards the dismissing edge.
  function position(event: PointerEvent) {
    return edge === 'bottom' ? event.clientY : edge === 'right' ? event.clientX : -event.clientX
  }

  function startDrag(event: PointerEvent<HTMLElement>) {
    if (!open || !event.isPrimary || event.button !== 0) return
    if ((event.target as Element).closest('button, a, input, select, textarea')) return
    const dialog = ref.current!
    // A new pull can catch the drawer while it is still sliding or snapping back.
    const bounds = dialog.getBoundingClientRect()
    const offset =
      edge === 'bottom'
        ? bounds.bottom - window.innerHeight
        : edge === 'right'
          ? bounds.right - window.innerWidth
          : -bounds.left
    const start = position(event)
    drag.current = {
      pointer: event.pointerId,
      start: start - offset,
      size: edge === 'bottom' ? bounds.height : bounds.width,
      last: start,
      time: event.timeStamp,
      velocity: 0,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    if (offset > 0) moveDrag(event)
  }

  function moveDrag(event: PointerEvent) {
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    const current = position(event)
    const distance = Math.max(0, current - state.start)
    const elapsed = event.timeStamp - state.time
    if (elapsed > 0) state.velocity = (current - state.last) / elapsed
    state.last = current
    state.time = event.timeStamp

    const dialog = ref.current!
    dialog.dataset.dragging = ''
    dialog.style.transform =
      edge === 'bottom'
        ? `translateY(${distance}px)`
        : `translateX(${edge === 'left' ? -distance : distance}px)`
    dialog.style.setProperty('--drawer-dim', String(Math.max(0, 1 - distance / state.size)))
  }

  function endDrag(event: PointerEvent) {
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    const distance = position(event) - state.start
    const flick = distance > 24 && event.timeStamp - state.time < 80 && state.velocity > 0.5
    resetDrag()
    if (distance > state.size * 0.25 || flick) onClose()
  }

  return portal(
    <dialog
      ref={ref}
      className="ui-drawer"
      data-side={edge}
      data-closing={!open || undefined}
      inert={!open}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.stopPropagation()
        event.preventDefault()
        if (open) onClose()
      }}
      onClick={(event) => {
        if (!open || event.target !== event.currentTarget) return
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
        const { clientX: x, clientY: y } = event
        if (x < left || x > right || y < top || y > bottom) onClose()
      }}
    >
      <div
        className="ui-drawer-head"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={resetDrag}
        onLostPointerCapture={resetDrag}
      >
        <span className="ui-drawer-handle" aria-hidden="true" />
        <h2 id={heading}>{title}</h2>
        <Button variant="ghost" icon="x" aria-label={t('common.close', 'Kapat')} onClick={onClose} />
      </div>
      <div className="ui-drawer-body">{children}</div>
      {footer != null && <div className="ui-drawer-foot">{footer}</div>}
    </dialog>,
    document.body,
  )
}
