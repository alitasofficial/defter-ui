import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'

// Inspect the actual distribution, not workspace src/index.ts. Changes are reviewed in Git.
const root = resolve(process.argv[3] || '.')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const entries = pkg.publishConfig?.exports ?? pkg.exports
const modules = Object.keys(entries).filter((key) => key !== './styles.css')
const program = ts.createProgram(
  modules.map((key) => resolve(root, entries[key].types)),
  {
    module: ts.ModuleKind.NodeNext,
    target: ts.ScriptTarget.ES2023,
    skipLibCheck: true,
    types: ['react', 'react-dom'],
  },
)
const checker = program.getTypeChecker()
const inventory = {}
for (const key of modules) {
  const file = program.getSourceFile(resolve(root, entries[key].types))
  assert(file, 'Missing types: ' + key)
  const names = checker
    .getExportsOfModule(checker.getSymbolAtLocation(file))
    .map((s) => s.name)
    .sort()
  const runtime = await import(pathToFileURL(resolve(root, entries[key].import)).href)
  const values = Object.keys(runtime).sort()
  assert.deepEqual(
    values.filter((n) => !names.includes(n)),
    [],
    key + ': runtime export missing a declaration',
  )
  inventory[key] = { values, types: names.filter((n) => !values.includes(n)) }
  if (key === '.') inventory[key].icons = [...runtime.iconNames].sort()
}
inventory['./styles.css'] = entries['./styles.css']
const snapshot = 'public-api.json'
if (process.argv[2] === '--write') writeFileSync(snapshot, JSON.stringify(inventory, null, 2) + '\n')
else if (process.argv[2] === '--print') console.log(JSON.stringify(inventory))
else {
  assert.deepEqual(
    inventory,
    JSON.parse(readFileSync(snapshot, 'utf8')),
    'Public exports changed; review the API diff and migration notes',
  )
  console.log('Public exports, types, icon names and CSS entry verified.')
}
