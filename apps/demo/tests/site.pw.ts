import { expect, test } from '@playwright/test'
import modules from '../src/domain/modules.json' with { type: 'json' }
const { menuGroups } = modules

test('giriş sayfaları HTML ile gelir; bilinmeyen sayfalar demoya yönlenmez', async ({
  request,
  page,
}) => {
  for (const url of ['/', '/showcase']) {
    const response = await request.get(url, { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain('href="/showcase/sales-invoices/new"')
    expect(html).toContain('href="/components"')
  }
  for (const url of ['/bilinmeyen', '/showcase/bilinmeyen', '/eksik.svg']) {
    expect((await request.get(url, { maxRedirects: 0 })).status()).toBe(404)
  }
  await page.goto('/#summary-view?tab=balances')
  await expect(page).toHaveURL('/showcase/ozet?tab=balances')
  await expect(page.locator('main h1')).toHaveText('Özet')
})

test('ana sayfa, katalog ve Showcase demo şirketi açmadan gezilebilir', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main h1')).toContainText('Defter UI')
  const menu = page.getByRole('navigation', { name: 'Ana menü' })
  await expect(menu.getByText('Dokümantasyon')).toHaveAttribute('href', '/docs/')
  await expect(page.locator('#rail')).toHaveCount(0)
  await page.getByRole('link', { name: 'Bileşenleri incele' }).click()
  await expect(page).toHaveURL('/components')
  await expect(page.getByRole('navigation', { name: 'Komponent dizini' })).toBeVisible()
  await page.getByRole('link', { name: 'UI demosu' }).click()
  await expect(page).toHaveURL('/showcase')
  await expect(page.locator('main h1')).toHaveText('Showcase')
  expect(await page.evaluate(() => localStorage.getItem('yalcinlar-demo-2541-v1'))).toBeNull()
  await page.getByRole('link', { name: 'Defter UI', exact: true }).click()
  await expect(page).toHaveURL('/')
  await menu.getByText('Dokümantasyon').click()
  await expect(page.locator('main h1')).toContainText('Defter UI')
  await page.goto('/docs')
  await expect(page.locator('.ref-hero h1')).toContainText('Defter UI')
  await page.goto('/docs/#/MoneyInput')
  await expect(page.locator('.ref-intro h1')).toHaveText('MoneyInput')
  expect(await page.evaluate(() => localStorage.getItem('yalcinlar-demo-2541-v1'))).toBeNull()
})

test('Showcase: menünün tüm sayfaları, formlar ve diğer kısayollar özgün çerçevede açılır', async ({
  page,
}) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/showcase')
  const links = await page
    .locator('main a')
    .evaluateAll((items) => items.map((a) => a.getAttribute('href')!))
  expect(links.length).toBe(new Set(links).size)
  for (const key of ['ozet', ...menuGroups.flatMap((group) => group.modules)]) {
    expect(links).toContain('/showcase/' + (key === 'tabs-form' ? 'modules' : key))
  }
  for (const href of links) {
    expect(href).toMatch(/^\/showcase\//)
    expect((await page.goto(href))?.ok(), href).toBe(true)
    await expect(page.locator('#top')).toBeVisible()
    // Compare the exact parent in the original demo, including pages reached
    // from the profile menu, not just the number of highlighted links.
    const parent: Record<string, string | null> = {
      transactions: 'ozet',
      history: 'modules',
      emails: 'modules',
      businesses: null,
      users: null,
      help: null,
    }
    const key = href.split('/')[2]
    const active = Object.hasOwn(parent, key) ? parent[key] : key
    const selected = page.locator('#rail a[aria-current="page"]')
    if (active) await expect(selected).toHaveAttribute('href', '/showcase/' + active)
    else await expect(selected).toHaveCount(0)
    await expect(page.locator('main h1').first()).toBeVisible()
    await expect(page.locator('main')).not.toContainText('Sayfa bulunamadı')
    await expect(page.locator('.ref-shell, iframe')).toHaveCount(0)
    await expect(page).toHaveURL(href)
  }
  expect(errors).toEqual([])
})

test('yeni satış faturası: iskonto, KDV, taslak koruması ve özgün menü', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Yeni Satış Faturası', exact: true }).click()
  await expect(page).toHaveURL('/showcase/sales-invoices/new')
  await expect(page.locator('main h1')).toHaveText('Yeni Satış Faturası')
  await expect(page.locator('#rail [aria-current]')).toContainText('Satış Faturaları')
  await expect(page.getByRole('combobox', { name: /Cari \(Müşteri\)/ })).toBeVisible()
  await page.getByLabel('1. satır Miktar', { exact: true }).fill('2')
  await page.getByLabel('1. satır Birim fiyat').fill('100')
  await page.getByLabel('1. satır İsk. %').fill('10')
  await expect(page.getByLabel('1. satır KDV %')).toHaveValue('KDV %20')
  await expect(page.locator('.editor-totals')).toContainText('216,00 ₺')
  const summary = page.locator('#rail').getByRole('link', { name: 'Özet', exact: true })
  await summary.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Düzenlemeye dön' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.editor-totals')).toContainText('216,00 ₺')
  await summary.click()
  await dialog.getByRole('button', { name: 'Kaydetmeden çık' }).click()
  await expect(page).toHaveURL('/showcase/ozet')
  await expect(page.locator('main h1')).toHaveText('Özet')
  await page.reload()
  await expect(page.locator('#rail [aria-current]')).toHaveText('Özet')
})

test('eski adresler, sorgular, menü ve tarayıcı geçmişi', async ({ page }) => {
  await page.goto('/#komponentler/Card/kod?ornek=CardTable')
  await expect(page).toHaveURL('/components/Card/kod?ornek=CardTable')
  await expect(page.locator('pre')).toContainText("from '@defter/ui'")
  await page.goto('/#cariler/view/cr001?tab=details')
  await expect(page).toHaveURL('/showcase/cariler/view/cr001?tab=details')
  const details = page.getByRole('button', { name: 'Cari Detayları' })
  await expect(details).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#rail').getByText('Modüller').click()
  await page.getByRole('button', { name: 'Menü sırası' }).click()
  await expect(page).toHaveURL('/showcase/modules?tab=order')
  await page.goBack()
  await expect(details).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/sales-invoices/view/sf048')
  await expect(page).toHaveURL('/showcase/sales-invoices/view/sf048')
  await page.getByRole('button', { name: 'Tahsil et', exact: true }).click()
  await expect(page).toHaveURL('/showcase/receipts/new')
  const cancel = page.getByRole('link', { name: 'İptal', exact: true })
  await expect(cancel).toHaveAttribute('href', '/showcase/sales-invoices/view/sf048')
  await cancel.click()
  await expect(page).toHaveURL('/showcase/sales-invoices/view/sf048')
})

test('seçili sayfa ikinci kez geçmişe girmez, arama sonucu yeni sekmede de Özet’i açar', async ({
  page,
}) => {
  await page.goto('/showcase/ozet')
  const link = page.locator('#rail').getByText('Cariler')
  await link.click()
  await expect(page.locator('main h1')).toHaveText('Cariler')
  await link.click()
  await expect(page.locator('#rail [aria-current]')).toHaveAttribute('href', '/showcase/cariler')
  await page.goBack()
  await expect(page).toHaveURL('/showcase/ozet')
  await page.getByLabel('Genel arama').fill('Özet')
  const result = page.locator('#top .global-results a').first()
  await expect(result).toHaveAttribute('href', '/showcase/ozet')
  // A modifier click opens an independent tab, not a window.opener popup.
  const newTab = page.context().waitForEvent('page')
  await result.click({ modifiers: ['ControlOrMeta'] })
  const tab = await newTab
  expect(tab).not.toBe(page)
  await expect(tab).toHaveURL('/showcase/ozet')
  await expect(tab.locator('main h1')).toHaveText('Özet')
  await tab.close()
})

test('dar ekranda rehber bağlantıları ve demo menüsü kullanılabilir', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  const width = () => page.evaluate(() => document.documentElement.scrollWidth)
  expect(await width()).toBeLessThanOrEqual(320)
  await page.getByRole('navigation', { name: 'Ana menü' }).getByText('Showcase').click()
  await expect(page.locator('main h1')).toHaveText('Showcase')
  expect(await width()).toBeLessThanOrEqual(320)
  await page.getByRole('link', { name: 'Satış Faturaları', exact: true }).click()
  await page.getByRole('button', { name: 'Menü', exact: true }).click()
  await page.locator('#rail').getByText('Cariler').click()
  await expect(page).toHaveURL('/showcase/cariler')
  await expect(page.locator('main h1')).toHaveText('Cariler')
  expect(await width()).toBeLessThanOrEqual(320)
})
