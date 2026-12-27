import { test, expect, type Page } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import type { Company } from '../src/domain/types'

function read<T>(path: string): T {
  return JSON.parse(
    readFileSync(new URL('../src/domain/' + path + '.json', import.meta.url), 'utf8'),
  ) as T
}
const { tableKeys } = read<{ tableKeys: string[] }>('modules')
const catalog = read<Record<string, { tab: number }>>('catalog')
const namesCount = readdirSync(new URL('../src/library/examples', import.meta.url)).filter((p) =>
  p.endsWith('.tsx'),
).length
const reports = Object.values(read<Record<string, string[]>>('reportGroups')).flat()

async function visit(page: Page, paths: string[]) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(page.url() + ' · ' + e.message))
  page.on('console', (e) => {
    if (e.type() === 'error' || e.type() === 'warning')
      errors.push(page.url() + ' · ' + e.text().slice(0, 160))
  })
  for (const path of new Set(paths)) {
    const stats = await page.evaluate(async (path) => {
      if (location.hash !== '#' + path) {
        const main = document.querySelector('main')!
        const old = main.firstElementChild
        location.hash = path
        // Each change of route replaces the current page, possibly after a lazy import.
        await new Promise<void>((resolve, reject) => {
          const expires = performance.now() + 8000
          function ready() {
            if (!old?.isConnected && main.children.length && main.innerText.trim() !== 'Yükleniyor…')
              resolve()
            else if (performance.now() > expires) reject(Error('Sayfa yüklenmedi ' + path))
            else requestAnimationFrame(ready)
          }
          requestAnimationFrame(ready)
        })
      }
      const main = document.querySelector('main')!
      const body = (main as HTMLElement).innerText
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        missing:
          !body.trim() || body.includes('Sayfa bulunamadı') || body.includes('Bu kayıt bulunamadı.'),
        badValue: /NaN|undefined|\[object Object\]/.test(body),
      }
    }, path)
    if (stats.missing || stats.badValue || stats.overflow > 1)
      errors.push(path + ' ' + JSON.stringify(stats))
    if (errors.length > 30) break
  }
  expect(errors).toEqual([])
}

test.describe('Gezinme', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(150000)
    await page.goto('/#summary-view')
    await expect(page.locator('main h1')).toHaveText('Özet')
  })
  test('katalogdaki tüm sayfalar, raporlar ve formlar', async ({ page }) => {
    await visit(page, [
      ...Object.keys(catalog),
      ...reports,
      'transactions',
      'users',
      'help',
      'businesses',
      'emails',
      'history',
    ])
  })
  test('modül listeleri, yeni kayıt, detay ve düzenleme formları telefonda', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    const company: Company = await page.evaluate(
      () => JSON.parse(localStorage.getItem('yalcinlar-demo-2541-v1')!).companies[0],
    )
    const paths = tableKeys.flatMap((k) => {
      const r = company.tables[k].find((x) => !x.paperIds)
      return [k, k + '/new', ...(r ? [k + '/view/' + r.id, k + '/edit/' + r.id] : [])]
    })
    await visit(page, [
      ...paths,
      ...reports,
      'settings',
      'tabs-form',
      'contact-moves/virman',
      'timber/new/receipts',
      'packing-list/view/' + company.tables['sales-invoices'][0].id,
    ])
  })
  test('her komponentin önizleme, kod ve özellik sekmeleri dar ekranda', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 })
    await page.goto('/#komponentler')
    await expect(page.locator('.demo-tile')).toHaveCount(namesCount)
    const names = await page.locator('.demo-tile h3').allTextContents()
    await visit(page, [
      'komponentler',
      ...names.flatMap((n) => ['', '/kod', '/ozellikler'].map((t) => 'komponentler/' + n + t)),
    ])
  })
})
