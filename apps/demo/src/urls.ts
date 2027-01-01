export const componentsRoot = '/components'

// Top-level demo pages outside the main menu (not report or setting keys).
export const standalonePages = new Set([
  'businesses',
  'users',
  'emails',
  'history',
  'help',
  'user-permissions',
  'user-permissions-form',
  'transactions',
])

// Keep the original Turkish paths and hash links readable without loading the demo.
export function componentsUrl(path: string) {
  const match = /^#?\/?(?:components|komponentler|koponentler)(?=\/|\?|$)/i.exec(path)
  if (!match) return null
  return componentsRoot + path.slice(match[0].length).replace(/\/+($|\?)/, '$1')
}
