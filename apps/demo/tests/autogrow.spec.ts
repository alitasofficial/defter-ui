import { expect, test, type Locator } from '@playwright/test'

async function expectExpanded(area: Locator) {
  await expect.poll(() => area.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(27)
  await expect
    .poll(() => area.evaluate((el) => el.scrollHeight - el.clientHeight))
    .toBeLessThanOrEqual(1)
}

test('açıklama satır sonlarıyla büyür, metin silinince tek satıra döner', async ({ page }) => {
  await page.goto('/components/AutoGrowTextarea')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const area = page.getByRole('textbox', { name: 'Satır açıklaması' })
  await expect(area).toHaveCSS('height', '27px')
  await area.fill('İlk kalem\nİkinci kalem\nÜçüncü kalem')
  await expectExpanded(area)
  await area.clear()
  await expect(area).toHaveCSS('height', '27px')
})

test('faturada yalnız açıklama genişliğe ve içeriğe uyum sağlar, çoğaltılan satır bağımsızdır', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/sales-invoices/new')
  const first = page.getByLabel('1. satır Açıklama')
  const quantity = page.getByLabel('1. satır Miktar', { exact: true })
  await expect(first).toHaveCSS('height', '27px')
  await first.fill('10x15x400 cm')
  await first.press('Enter')
  await first.pressSequentially('10x15x500 cm')
  await expect(first).toHaveValue('10x15x400 cm\n10x15x500 cm')
  await expectExpanded(first)
  await expect(quantity).toHaveCSS('height', '27px')
  expect((await first.boundingBox())!.y).toBe((await quantity.boundingBox())!.y)

  await page.getByRole('button', { name: '1. satır Çoğalt' }).click()
  const copy = page.getByLabel('2. satır Açıklama')
  await expect(copy).toHaveValue('10x15x400 cm\n10x15x500 cm')
  await expectExpanded(copy)
  await first.clear()
  await expect(first).toHaveCSS('height', '27px')
  await expectExpanded(copy)

  await page.setViewportSize({ width: 320, height: 844 })
  await first.fill('10x15x400 cm · 75 adet · 4,500 m³ / 10x15x500 cm · 125 adet · 9,375 m³')
  await expectExpanded(first)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  // The desktop description column is narrower than the full-width mobile field.
  await page.setViewportSize({ width: 1280, height: 900 })
  await expectExpanded(first)
})
