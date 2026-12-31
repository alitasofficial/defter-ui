import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const { devDependencies } = JSON.parse(readFileSync('package.json', 'utf8'))
const { packageManager } = JSON.parse(readFileSync('../../package.json', 'utf8'))
const example = readFileSync('README.md', 'utf8').match(/```tsx\r?\n([\s\S]*?)```/)
assert(example, 'README: TSX kullanım örneği eksik')
const pnpm = process.env.npm_execpath
assert(pnpm, 'pnpm run test:package ile çalıştırın')

function run(cwd, command, ...args) {
  const cli = /\.[cm]?js$/.test(command)
  execFileSync(cli ? process.execPath : command, cli ? [command, ...args] : args, {
    cwd,
    stdio: 'inherit',
  })
}

// Only the tarball is installed; no workspace link, path alias or ambient Vite CSS declaration.
const dir = mkdtempSync(join(tmpdir(), 'defter-ui-'))
try {
  run(process.cwd(), pnpm, 'pack', '--pack-destination', dir)
  const tar = readdirSync(dir).find((name) => name.endsWith('.tgz'))
  assert(tar, 'pnpm pack arşiv üretmedi')
  const peers = ['react', 'react-dom', '@types/react', '@types/react-dom', 'typescript']
  const dependencies = Object.fromEntries(peers.map((key) => [key, devDependencies[key]]))
  dependencies['@defter/ui'] = 'file:./' + tar
  const consumer = { private: true, type: 'module', packageManager, dependencies }
  writeFileSync(join(dir, 'package.json'), JSON.stringify(consumer))
  const extraEntries =
    "export { Frame } from '@defter/ui/shell'\nexport { parseDecimal } from '@defter/ui/utils'\n"
  writeFileSync(join(dir, 'example.tsx'), example[1] + extraEntries)
  cpSync('tests/package/inspect.js', join(dir, 'inspect.js'))

  run(dir, pnpm, 'install', '--offline', '--ignore-scripts', '--ignore-workspace')
  for (const [module, resolution] of [
    ['NodeNext', 'NodeNext'],
    ['ESNext', 'Bundler'],
  ]) {
    run(
      dir,
      pnpm,
      'exec',
      'tsc',
      '--noEmit',
      '--strict',
      '--noUncheckedSideEffectImports',
      '--target',
      'ES2023',
      '--module',
      module,
      '--moduleResolution',
      resolution,
      '--jsx',
      'react-jsx',
      'example.tsx',
    )
  }
  run(dir, process.execPath, 'inspect.js')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
