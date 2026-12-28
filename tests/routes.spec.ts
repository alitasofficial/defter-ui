import { test, expect, type Page } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import type { Company } from '../src/domain/types'

function read<T>(path: string): T {
  return JSON.parse(
    readFileSync(new URL('../src/domain/' + path + '.json', import.meta.url), 'utf8'),
  ) as T
}
const { tableKeys, menuGroups } = read<{ tableKeys: string[]; menuGroups: { modules: string[] }[] }>(
  'modules',
)
const enabled = menuGroups.flatMap((group) => group.modules)
const retired = tableKeys.filter((key) => !enabled.includes(key))
const aliases = read<Record<string, string>>('aliases')
function retiredPath(path: string) {
  const key = path.replace(/^#/, '').split(/[/?]/)[0]
  return (
    retired.includes((aliases[key] || key).split('/')[0]) ||
    ['packing-list', 'timber-drivers', 'timber-sellers'].includes(key)
  )
}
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
        links: [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((a) => a.hash),
        hash: location.hash,
        overflow: document.documentElement.scrollWidth - innerWidth,
        missing:
          !body.trim() || body.includes('Sayfa bulunamadı') || body.includes('Bu kayıt bulunamadı.'),
        badValue: /NaN|undefined|\[object Object\]/.test(body),
      }
    }, path)
    const stale = stats.links.filter(retiredPath)
    if (stale.length) errors.push(path + ' eski bağlantılar ' + stale.join(', '))
    if (stats.missing || stats.badValue || stats.overflow > 1)
      errors.push(path + ' ' + JSON.stringify({ ...stats, links: undefined }))
    if (retiredPath(path)) await expect(page).toHaveURL(/#summary-view$/)
    else if (enabled.includes(path)) expect(stats.hash).toBe('#' + path)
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
  test('kalan modüllerin listeleri, formları ve kaldırılanların eski adresleri telefonda', async ({
    page,
  }) => {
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
      'papers/out',
      'payment-form',
      'sales-order-lines',
      'timber/new/receipts',
      'packing-list/view/' + company.tables['sales-invoices'][0].id,
    ])
  })
})

test('tek mobil menüden her komponentin önizleme, kod ve özellik sekmelerine erişilir', async ({
  page,
}) => {
  test.setTimeout(150000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error' || e.type() === 'warning') errors.push(e.text().slice(0, 160))
  })
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/components')
  await expect(page.locator('.demo-tile')).toHaveCount(namesCount)
  await expect(page.locator('main .library-index, .mobile-index')).toHaveCount(0)
  const names = await page.locator('.tile-head h2').allTextContents()
  const sidebar = page.locator('aside')
  await expect(sidebar).toHaveCount(1)
  for (const name of names) {
    await page.getByRole('button', { name: 'Menü', exact: true }).click()
    await sidebar.getByRole('link', { name, exact: true }).click()
    await expect(sidebar).toBeHidden()
    await expect(page.locator('.entry-name h1')).toHaveText(name)
    for (const [label, suffix, content] of [
      ['Önizleme', '', '.example-body'],
      ['Kod', '/kod', 'pre'],
      ['Özellikler', '/ozellikler', 'table'],
    ]) {
      if (suffix) await page.locator('.example-bar').getByRole('link', { name: label }).click()
      await expect(page).toHaveURL('/components/' + name + suffix)
      await expect(page.locator('.example-box ' + content)).toBeVisible()
      const stats = await page.evaluate(() => ({
        links: [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="/#"]')].map(
          (a) => a.hash,
        ),
        overflow: document.documentElement.scrollWidth - innerWidth,
        text: document.querySelector('main')!.innerText,
      }))
      if (
        stats.links.some(retiredPath) ||
        stats.overflow > 1 ||
        /NaN|undefined|\[object Object\]/.test(stats.text)
      )
        errors.push(name + suffix)
    }
  }
  expect(errors).toEqual([])
})
