import { useLayoutEffect, useSyncExternalStore } from 'react'
import { useDefterScope } from '../provider.js'
export type Mode = 'classic' | 'wide'

export const modes: Record<Mode, string> = { classic: 'Klasik', wide: 'Ferah' }
const key = 'defter-ui-mode'

function isMode(value: unknown): value is Mode {
  return typeof value === 'string' && Object.hasOwn(modes, value)
}

function storedMode() {
  try {
    const value = localStorage.getItem(key)
    if (value === null) return
    if (isMode(value)) return value
    saveMode('classic')
    return 'classic'
  } catch {
    // Storage can be disabled. Keep the selection for this page.
  }
}

function saveMode(mode: Mode) {
  try {
    localStorage.setItem(key, mode)
  } catch {
    // The in-memory mode still works.
  }
}

// One subscription group owns the legacy body class. Local providers never write it.
const listeners = new Set<() => void>()
let current: Mode = 'classic'
let previous: Mode | undefined
function update(mode: Mode) {
  current = mode
  if (!listeners.size) return
  document.body.classList.remove(mode === 'wide' ? 'classic' : 'wide')
  document.body.classList.add(mode)
  for (const listener of listeners) listener()
}
function sync(event: StorageEvent) {
  if (event.key === key || event.key === null) update(storedMode() ?? 'classic')
}
function restore(event: PageTransitionEvent) {
  if (event.persisted) update(storedMode() ?? current)
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    previous = document.body.classList.contains('wide')
      ? 'wide'
      : document.body.classList.contains('classic')
        ? 'classic'
        : undefined
    update(storedMode() ?? current)
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', restore)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size) return
    window.removeEventListener('storage', sync)
    window.removeEventListener('pageshow', restore)
    document.body.classList.remove(current)
    if (previous) document.body.classList.add(previous)
  }
}
function selectMode(next: Mode) {
  if (!isMode(next)) return
  saveMode(next)
  update(next)
}
const idle = () => () => {}
const server = (): Mode => 'classic'
const snapshot = () => current
export function useDisplayMode(legacyMode?: Mode) {
  const scope = useDefterScope()
  const mode = useSyncExternalStore(scope ? idle : subscribe, snapshot, server)
  useLayoutEffect(() => {
    if (!scope && legacyMode !== undefined && !storedMode())
      selectMode(isMode(legacyMode) ? legacyMode : 'classic')
  }, [scope, legacyMode])
  return { mode: scope?.density ?? mode, setMode: scope?.setDensity ?? selectMode }
}
