import { test, expect, type Page } from '@playwright/test'
import { readdirSync } from 'node:fs'
import {
  aliases,
  catalog,
  demoReports,
  demoUrl,
  moduleIds as enabled,
  tableKeys,
} from '../src/domain/navigation'
import type { Company } from '../src/domain/types'

const retired = tableKeys.filter((key) => !enabled.includes(key))
function retiredPath(path: string) {
  const key = path.replace(/^\/?#?\/?/, '').split(/[/?]/)[0]
  return (
    retired.includes((aliases[key] || key).split('/')[0]) ||
    ['packing-list', 'timber-drivers', 'timber-sellers'].includes(key)
  )
}
const namesCount = readdirSync(new URL('../src/catalog/examples', import.meta.url)).filter((p) =>
  p.endsWith('.tsx'),
).length

async function visit(page: Page, paths: string[]) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(page.url() + ' · ' + e.message))
  page.on('console', (e) => {
    if (e.type() === 'error' || e.type() === 'warning')
      errors.push(page.url() + ' · ' + e.text().slice(0, 160))
  })
  const visited = new Set<string>()
  for (const path of new Set(paths)) {
    const canonical = demoUrl(path)
    const incoming = '/' + path
    if (incoming !== canonical) {
      // Check every alias, including retired forms. Load each destination in Chromium once.
      const response = await page.request.get(incoming, { maxRedirects: 0 })
      if (![301, 302, 307, 308].includes(response.status()) || response.headers().location !== canonical)
        errors.push(
          incoming +
            ' → ' +
            response.status() +
            ' ' +
            response.headers().location +
            ' (beklenen ' +
            canonical +
            ')',
        )
      await response.dispose()
    }
    if (retiredPath(path)) expect(canonical).toBe('/')
    else if (enabled.includes(path)) expect(canonical).toBe(path === 'tabs-form' ? '/modules' : incoming)
    if (visited.has(canonical)) continue
    visited.add(canonical)
    const response = await page.goto(canonical, { waitUntil: 'domcontentloaded' })
    if (!response?.ok()) {
      errors.push(canonical + ' HTTP ' + response?.status())
      continue
    }
    await page.locator('main').waitFor()
    const stats = await page.evaluate(() => {
      const body = document.querySelector('main')!.innerText
      return {
        links: [...document.querySelectorAll<HTMLAnchorElement>('a[href^="/"], a[href^="#"]')].map((a) =>
          a.getAttribute('href')!,
        ),
        pathname: location.pathname + location.search + location.hash,
        overflow: document.documentElement.scrollWidth - innerWidth,
        missing:
          !body.trim() || body.includes('Sayfa bulunamadı') || body.includes('Bu kayıt bulunamadı.'),
        badValue: /NaN|undefined|\[object Object\]/.test(body),
      }
    })
    const stale = stats.links.filter(
      (url) => retiredPath(url) || url.startsWith('#') || url.startsWith('/#') || url === '/tabs-form',
    )
    if (stale.length) errors.push(path + ' eski bağlantılar ' + stale.join(', '))
    if (stats.missing || stats.badValue || stats.overflow > 1 || stats.pathname !== canonical)
      errors.push(path + ' ' + JSON.stringify({ ...stats, links: undefined }))
    if (errors.length > 30) break
  }
  expect(errors).toEqual([])
}

// These scans load hundreds of documents. Keep traces for the focused interaction tests.
test.use({ trace: 'off' })

test.describe('Gezinme', () => {
  test.describe.configure({ mode: 'parallel' })
  test.beforeEach(async ({ page }) => {
    test.setTimeout(300000)
    await page.goto('/')
    await expect(page.locator('main h1')).toHaveText('Özet')
  })
  const sections = {
    'ayar formları': [] as string[],
    'ayar sayfaları': [] as string[],
    raporlar: [...demoReports],
    'diğer sayfalar ve eski bağlantılar': [
      'transactions',
      'users',
      'help',
      'businesses',
      'emails',
      'history',
    ],
  }
  for (const path of Object.keys(catalog)) {
    const url = demoUrl(path)
    if (url.startsWith('/settings/'))
      sections[path.endsWith('-form') ? 'ayar formları' : 'ayar sayfaları'].push(path)
    else if (url.startsWith('/reports/')) sections.raporlar.push(path)
    else sections['diğer sayfalar ve eski bağlantılar'].push(path)
  }
  for (const [title, paths] of Object.entries(sections)) {
    test('katalogdaki ' + title, async ({ page }) => {
      await visit(page, paths)
    })
  }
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
      ...demoReports,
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
  // Wait for React to attach the mobile menu handler to the server-rendered button.
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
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
        links: [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="/"]')].map(
          (a) => a.pathname,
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
