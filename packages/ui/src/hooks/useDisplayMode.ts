import { useEffect, useLayoutEffect, useState } from 'react'
export type Mode = 'classic' | 'wide'

export const modes: Record<Mode, string> = { classic: 'Klasik', wide: 'Ferah' }
const key = 'defter-ui-mode'

function isMode(value: unknown): value is Mode {
  return typeof value === 'string' && Object.hasOwn(modes, value)
}

function storedMode() {
  try {
    const value = localStorage.getItem(key)
    if (value !== null) return isMode(value) ? value : 'classic'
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

export function useDisplayMode(legacyMode?: Mode) {
  const [mode, setMode] = useState<Mode>('classic')

  // The server and first client render must match before applying local preferences.
  useLayoutEffect(() => {
    setMode(storedMode() ?? (isMode(legacyMode) ? legacyMode : 'classic'))
  }, [legacyMode])

  useLayoutEffect(() => {
    document.body.classList.add(mode)
    return () => document.body.classList.remove(mode)
  }, [mode])

  useEffect(() => {
    // Only the demo can supply the preference saved in older company databases.
    const stored = storedMode()
    if (stored || legacyMode) saveMode(stored ?? (isMode(legacyMode) ? legacyMode : 'classic'))
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) setMode(storedMode() ?? 'classic')
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) setMode(storedMode() ?? 'classic')
    }
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', restore)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', restore)
    }
  }, [legacyMode])

  function selectMode(next: Mode) {
    setMode(next)
    saveMode(next)
  }
  return { mode, setMode: selectMode }
}
