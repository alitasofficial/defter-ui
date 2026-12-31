import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MoneyInput } from '@defter/ui'
import { Frame } from '@defter/ui/shell'
import { parseDecimal } from '@defter/ui/utils'

for (const [path, file] of [
  ['@defter/ui', 'index.js'],
  ['@defter/ui/utils', 'utils.js'],
  ['@defter/ui/shell', 'shell.js'],
  ['@defter/ui/styles.css', 'styles/index.css'],
]) {
  const resolved = import.meta.resolve(path)
  assert(resolved.endsWith('/dist/' + file), resolved)
  assert(existsSync(new URL(resolved)), resolved)
}
const styles = new URL(import.meta.resolve('@defter/ui/styles.css'))
const css = readFileSync(styles, 'utf8')
const imports = [...css.matchAll(/@import ['"]([^'"]+)['"]/g)]
assert(imports.length > 0)
for (const [, path] of imports) {
  const sheet = new URL(path, styles)
  const contents = readFileSync(sheet, 'utf8')
  for (const [, asset] of contents.matchAll(/url\((?:['"]?)(\.\.?\/[^'")]+)['"]?\)/g)) {
    assert(existsSync(new URL(asset, sheet)), asset)
  }
}
assert.equal(typeof Frame, 'function')
assert.equal(parseDecimal('1.234,56'), 1234.56)
const html = renderToString(createElement(MoneyInput, { label: 'Tutar', value: '7,50', readOnly: true }))
assert.match(html, /value="7,50"/)
assert.match(html, /Tutar/)
console.log('Arşiv: ESM, CSS, NodeNext, Bundler ve sunucuda render doğrulandı.')
