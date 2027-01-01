/** Columns are in paste order. A missing mapper never means "skip this cell". */
export interface EditableRowColumn<T> {
  key: string
  /** Return an immutable draft with the same row key, or null to reject the entire range. */
  paste?: (row: Readonly<T>, text: string, index: number) => T | null
  /** Passed to the actual Defter field via context.cell(key). */
  error?: (row: Readonly<T>, index: number) => string | undefined
}

const maxCharacters = 1_000_000
const maxCells = 10_000
const maxLines = 1_000

function separator(char: string) {
  return char === '\t' || char === '\r' || char === '\n'
}

// Excel escapes tabs, line breaks and double quotes inside quoted cells.
// Scan once: splitting first loses those boundaries and can allocate millions of empty cells.
export function parseTsv(text: string): string[][] | 'limit' | 'format' {
  if (text.length > maxCharacters) return 'limit'
  const result: string[][] = []
  let row: string[] = []
  let cursor = 0
  let count = 0
  while (true) {
    if (++count > maxCells || result.length >= maxLines) return 'limit'
    if (text[cursor] === '"') {
      const start = ++cursor
      while (cursor < text.length) {
        if (text[cursor] !== '"') cursor++
        else if (text[cursor + 1] === '"') cursor += 2
        else break
      }
      if (cursor === text.length) return 'format'
      row.push(text.slice(start, cursor).replaceAll('""', '"'))
      cursor++
      if (cursor < text.length && !separator(text[cursor])) return 'format'
    } else {
      const start = cursor
      while (cursor < text.length && !separator(text[cursor])) cursor++
      row.push(text.slice(start, cursor))
    }
    if (text[cursor] === '\t') {
      cursor++
      continue
    }
    if (result.length && result[0].length !== row.length) return 'format'
    result.push(row)
    if (text[cursor] === '\r' && text[cursor + 1] === '\n') cursor++
    if (++cursor >= text.length) return result
    row = []
  }
}

type PastePlan<T> = {
  rows: readonly T[]
  rowKey: (row: T) => string | number
  createRow: () => T
  columns: readonly EditableRowColumn<T>[]
  index: number
  column: string
  maxRows: number
  canWrite: (index: number, columns: readonly string[]) => boolean
}

export type PasteIssue = 'limit' | 'format' | 'range' | 'locked' | 'invalid' | 'identity'

// Nothing is committed here. The caller either receives *all* rows or one failure.
export function pasteRows<T>(
  { rows, rowKey, createRow, columns, index, column, maxRows, canWrite }: PastePlan<T>,
  text: string,
): T[] | PasteIssue {
  const cells = parseTsv(text)
  if (typeof cells === 'string') return cells
  const keys = columns.map((item) => item.key)
  const offset = keys.indexOf(column)
  const end = offset + cells[0].length
  const bottom = index + cells.length
  if (
    offset < 0 ||
    end > columns.length ||
    new Set(keys).size !== keys.length ||
    (bottom > rows.length && !(bottom <= maxRows))
  )
    return 'range'

  const target = keys.slice(offset, end)
  const mappers = columns.slice(offset, end).map((item) => item.paste)
  if (!mappers.every((map) => map !== undefined)) return 'locked'
  for (let i = index; i < Math.min(bottom, rows.length); i++) {
    if (!canWrite(i, target)) return 'locked'
  }

  const ids = new Set(rows.map(rowKey))
  if (ids.size !== rows.length) return 'identity'
  const next = [...rows]
  try {
    for (let i = index; i < bottom; i++) {
      const added = i >= rows.length
      let draft = added ? createRow() : rows[i]
      const key = rowKey(draft)
      if (added && ids.has(key)) return 'identity'
      ids.add(key)
      for (const [j, value] of cells[i - index].entries()) {
        const result = mappers[j](draft, value, i)
        if (result == null) return 'invalid'
        if (rowKey(result) !== key) return 'identity'
        draft = result
      }
      next[i] = draft
    }
  } catch {
    return 'invalid'
  }
  return next
}
