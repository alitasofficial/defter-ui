import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { scopeAttributes, useDefterScope } from '../provider.js'

// Native focus and pointer events cross portal boundaries outside React's event tree.
// Mark child portals with their logical owners; unrelated overlays still count as outside.
const Owners = createContext('')
export function PortalOwner({ id, children }: { id: string; children: ReactNode }) {
  const parent = useContext(Owners)
  return <Owners value={parent ? parent + ' ' + id : id}>{children}</Owners>
}
export function belongsToLayer(target: Node, id: string) {
  const node = target instanceof Element ? target : target.parentElement
  return !!node
    ?.closest('[data-defter-owners]')
    ?.getAttribute('data-defter-owners')
    ?.split(' ')
    .includes(id)
}

const idle = () => () => {}
const client = () => true
const server = () => false

/** Defer an initially open layer until after hydration. */
export function useClient() {
  return useSyncExternalStore(idle, client, server)
}

export function useDialog(
  ref: RefObject<HTMLDialogElement | null>,
  visible: boolean,
  focus: string,
  returnFocusRef?: RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!visible || !dialog) return
    const doc = dialog.ownerDocument
    const active = returnFocusRef?.current ?? doc.activeElement
    dialog.showModal()
    ;(
      dialog.querySelector<HTMLElement>('[data-focus]') ?? dialog.querySelector<HTMLElement>(focus)
    )?.focus()
    return () => {
      dialog.close()
      // React may already have removed the portal before the native close algorithm runs.
      if (
        active instanceof HTMLElement &&
        active !== doc.body &&
        active.isConnected &&
        (!doc.activeElement || doc.activeElement === doc.body || dialog.contains(doc.activeElement))
      ) {
        active.focus({ preventScroll: true })
      }
    }
  }, [ref, visible, focus, returnFocusRef])
}

// Legacy hosts may set density and token overrides on a plain data-defter-ui container.
// The marker is inert and valid even inside a table/form. Never copy unrelated host CSS.
function Portal({ children, host }: { children: ReactNode; host: Element }) {
  const scope = useDefterScope()
  const owners = useContext(Owners)
  const source = useRef<HTMLTemplateElement>(null)
  const target = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (scope || !source.current || !target.current) return
    const origin = source.current.parentElement?.closest<HTMLElement>('[data-defter-ui]')
    const node = target.current
    if (!origin || origin.contains(host)) return
    const sync = () => {
      const css = getComputedStyle(origin)
      node.style.cssText = ''
      for (const name of css) {
        if (
          /^--(?:(?:color|space|radius|shadow|text|font|weight|leading|control|field|icon|nav|rail|menu|row|page|opacity|primary)-|(?:border|divider|focus-ring|chrome|top|pad|side|ink|blue|muted|line2?|fog|gray|radius)$)/.test(
            name,
          )
        ) {
          node.style.setProperty(name, css.getPropertyValue(name))
        }
      }
      const lang = origin.closest('[lang]')?.getAttribute('lang')
      if (lang) node.lang = lang
      else node.removeAttribute('lang')
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(origin, {
      attributes: true,
      attributeFilter: ['style', 'class', 'data-defter-ui', 'lang'],
    })
    window.addEventListener('resize', sync)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', sync)
    }
  }, [host, scope])
  return (
    <>
      {!scope && <template ref={source} />}
      {createPortal(
        <div
          ref={target}
          data-defter-owners={owners || undefined}
          data-defter-ui="portal"
          {...(scope && scopeAttributes(scope))}
        >
          {children}
        </div>,
        host,
      )}
    </>
  )
}
export function portal(content: ReactNode, host: Element) {
  return <Portal host={host}>{content}</Portal>
}
