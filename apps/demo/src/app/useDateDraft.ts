import { useState } from 'react'
import { useDemo } from './Demo'

// Keep partial keyboard input separate from the ISO date stored in the ledger.
export function useDateDraft(initial = '') {
  const { fmt } = useDemo()
  const [value, setValue] = useState(initial ? fmt(initial) : '')
  const [iso, setIso] = useState(initial)
  function onChange(text: string, date: string | null) {
    setValue(text)
    setIso(date ?? '')
  }
  return { iso, input: { value, onChange, showToday: false } }
}
