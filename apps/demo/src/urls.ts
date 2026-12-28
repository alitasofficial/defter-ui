export const componentsRoot = '/components'

// Keep the original Turkish paths and hash links readable without loading the demo.
export function componentsUrl(path: string) {
  const match = /^#?\/?(?:components|komponentler|koponentler)(?=\/|\?|$)/i.exec(path)
  if (!match) return null
  return componentsRoot + path.slice(match[0].length).replace(/\/+($|\?)/, '$1')
}
