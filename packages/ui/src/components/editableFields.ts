import type { KeyboardEvent } from 'react'

export function fields(row: HTMLElement) {
  return Array.from(row.querySelectorAll<HTMLElement>('input,select,textarea,[role="textbox"]')).filter(
    (field) =>
      field.closest('.ui-editable-row') === row &&
      field.tabIndex >= 0 &&
      !field.matches(
        ':disabled,[readonly],[type="hidden"],[type="button"],[type="submit"],[type="reset"]',
      ) &&
      !field.closest(
        '[hidden],[inert],[aria-disabled="true"],[aria-hidden="true"],[aria-readonly="true"]',
      ) &&
      field.getClientRects().length > 0 &&
      getComputedStyle(field).visibility === 'visible',
  )
}

export function textInput(target: HTMLElement) {
  return (
    target instanceof HTMLInputElement &&
    ['text', 'search', 'tel', 'email', 'url', 'number'].includes(target.type) &&
    !target.closest('[role="combobox"]')
  )
}

export function canWrite(row: HTMLElement, keys: readonly string[]) {
  const visible = fields(row)
    .map((field) => field.dataset.editableCell)
    .filter((name) => name !== undefined)
  const start = visible.indexOf(keys[0])
  // A reordered, missing or ambiguous target must not shift values into another column.
  return (
    start >= 0 &&
    new Set(visible).size === visible.length &&
    keys.every((key, offset) => visible[start + offset] === key)
  )
}

export function navigate(
  event: KeyboardEvent<HTMLDivElement>,
  index: number,
  rowAt: (index: number) => HTMLDivElement | undefined,
  enterNavigation: boolean,
  add: () => void,
) {
  const target = event.target as HTMLElement
  if (
    event.defaultPrevented ||
    event.nativeEvent.isComposing ||
    event.nativeEvent.keyCode === 229 ||
    target.closest('.ui-editable-row') !== event.currentTarget
  )
    return
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault()
    if (!event.repeat) add()
    return
  }
  if (event.ctrlKey || event.metaKey || target.closest('select,[role="combobox"]')) return
  const enter = enterNavigation && !event.altKey && event.key === 'Enter' && textInput(target)
  const vertical =
    event.altKey && !event.shiftKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')
  if (!enter && !vertical) return
  const current = fields(event.currentTarget)
  const position = current.indexOf(target)
  if (position < 0) return
  const step = event.shiftKey || event.key === 'ArrowUp' ? -1 : 1
  if (enter) {
    event.preventDefault()
    const adjacent = current[position + step]
    if (adjacent) return adjacent.focus()
  }
  const column = target.dataset.editableCell
  for (let i = index + step; ; i += step) {
    const node = rowAt(i)
    if (!node) return
    const candidates = fields(node)
    const destination = enter
      ? candidates.at(step === 1 ? 0 : -1)
      : column === undefined
        ? candidates[position]
        : candidates.find((field) => field.dataset.editableCell === column)
    if (destination) {
      event.preventDefault()
      destination.focus()
      return
    }
  }
}
