import { expect, test } from '@playwright/test'

test('katalogda iki küçük alan bir orta alanla hizalanır ve dar ekranda alt alta geçer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/components/Input?ornek=InputWidths')
  await expect(page.locator('body')).toHaveClass(/classic|wide/)
  const example = page.locator('[data-demo="Input"]')
  const date = example.getByLabel('Tarih', { exact: true })
  const reference = example.getByLabel('Referans', { exact: true })
  const party = example.getByRole('combobox', { name: 'Cari (Müşteri)' })
  await expect(date).toHaveCSS('width', '200px')
  await expect(party).toHaveCSS('width', '416px')
  const right = (element: Element) => element.getBoundingClientRect().right
  expect(await reference.evaluate(right)).toBe(await party.evaluate(right))
  await page.setViewportSize({ width: 320, height: 844 })
  expect((await reference.boundingBox())!.y).toBeGreaterThan((await date.boundingBox())!.y)
  expect(await party.evaluate(right)).toBeLessThanOrEqual(320)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('satış faturası kısa alanları ve cariyi standart genişlikte gösterir', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto('/sales-invoices/new')
  const date = page.locator('input[name="date"]')
  const due = page.getByLabel('Vade tarihi')
  const reference = page.getByRole('textbox', { name: 'Referans' })
  const customer = page.getByRole('combobox', { name: 'Cari (Müşteri)' })
  for (const control of [date, due, reference, customer]) {
    await expect(control).toHaveCSS('width', control === customer ? '416px' : '200px')
    await expect(control).toHaveCSS('height', '27px')
  }
  const selectors = page.getByRole('combobox', { name: /^(Proje|Para birimi)$/ })
  await expect(selectors).toHaveCount(0)
  await date.fill('2027-01-28')
  await page.getByLabel('Belge tarihine gün ekle').selectOption('7')
  await expect(due).toHaveValue('04.02.2027')
  await customer.fill('Mavi Liman')
  await customer.press('Enter')
  await expect(page.getByLabel('Kur (USD)')).toHaveCSS('width', '200px')
  await expect(page.getByLabel('1. satır Birim fiyat')).toHaveAccessibleDescription('USD')
  await expect(selectors).toHaveCount(0)

  await page.setViewportSize({ width: 320, height: 844 })
  await expect(customer).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('işlem kartları başlıklıdır, tarih ve referans alanları küçük genişliktedir', async ({ page }) => {
  for (const path of [
    '/receipts/new',
    '/journal-entries/new',
    '/papers/new',
    '/papers/out',
    '/contact-moves/virman',
  ]) {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(path)
    const card = page.locator('main form > section.panel:has(input[name="ref"])')
    const date = card.locator('input[name="date"]').first()
    const reference = card.locator('input[name="ref"]')
    await expect(card.locator(':scope > .panel-head'), path).toHaveText(/\S/)
    await expect(date, path).toHaveCSS('width', '200px')
    await expect(reference, path).toHaveCSS('width', '200px')
    await expect(page.getByLabel('Proje', { exact: true }), path).toHaveCount(0)
    if (path === '/receipts/new') {
      const account = page.getByRole('combobox', { name: 'Tahsilat hesabı' })
      const amount = page.getByLabel('Tutar (TRY)')
      await expect(account).toHaveCSS('width', '416px')
      expect((await amount.boundingBox())!.y).toBe((await account.boundingBox())!.y)
      const left = (await date.boundingBox())!
      const right = (await reference.boundingBox())!
      expect(right.y).toBe(left.y)
      expect(right.x - left.x - left.width).toBe(16)
      await page.setViewportSize({ width: 320, height: 844 })
      expect((await reference.boundingBox())!.y).toBeGreaterThan((await date.boundingBox())!.y)
      expect((await amount.boundingBox())!.y).toBeGreaterThan((await account.boundingBox())!.y)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    }
  }
})

test('fatura açıklaması ayrı kartta büyür ve silinince küçülür', async ({ page }) => {
  await page.goto('/sales-invoices/new')
  const description = page.locator('textarea[name="description"]')
  const card = page.locator('form > section').filter({ has: description })
  await expect(card.getByText('Açıklama', { exact: true })).toBeVisible()
  await expect(card.locator('input[name="date"]')).toHaveCount(0)
  await expect(description).toHaveCSS('height', '27px')
  const text = 'Birinci sevkiyat\nİkinci sevkiyat\nTeslimat notu'
  await description.fill(text)
  await expect(description).toHaveValue(text)
  await expect.poll(() => description.evaluate((el) => el.clientHeight)).toBeGreaterThan(27)
  await description.clear()
  await expect(description).toHaveCSS('height', '27px')
})
