import { useCallback, useRef, useState, type ReactNode } from 'react'

export type ToastOptions = { duration?: number; priority?: 'normal' | 'critical' }
type Notice = ToastOptions & { id: number; children: ReactNode }

/** Render just the first notice. A stale close callback never dismisses the next notice. */
export function useToastQueue() {
  const serial = useRef(0)
  const [notices, replace] = useState<Notice[]>([])
  const push = useCallback((children: ReactNode, options?: ToastOptions) => {
    const item: Notice = { ...options, id: ++serial.current, children }
    replace((previous) => [...previous, item])
    return item.id
  }, [])
  const dismiss = useCallback((id: number) => {
    replace((previous) => previous.filter((item) => item.id !== id))
  }, [])
  const clear = useCallback(() => replace([]), [])
  const current: Notice | undefined = notices[0]
  const toast = current
    ? {
        children: current.children,
        priority: current.priority,
        duration: current.duration,
        onClose: () => dismiss(current.id),
      }
    : null
  return { toast, id: current?.id, pending: notices.length, push, dismiss, clear }
}
