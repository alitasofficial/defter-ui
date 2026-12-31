import { cpSync, rmSync } from 'node:fs'

// Keep source paths for the workspace and the same relative CSS/font paths in the archive.
const dist = new URL('../dist/', import.meta.url)
rmSync(dist, { recursive: true, force: true })
for (const dir of ['styles', 'assets']) {
  cpSync(new URL('../src/' + dir, import.meta.url), new URL(dir, dist), { recursive: true })
}
