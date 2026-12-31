import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let url: string

test.beforeAll(async () => {
  server = await createServer({
    configFile: false,
    root: import.meta.dirname,
    server: { host: '127.0.0.1', port: 0 },
  })
  await server.listen()
  url = server.resolvedUrls!.local[0]
})

test.afterAll(async () => {
  await server?.close()
})

test('hata ve ipucu eklenip kalkarken düğüm, odak, seçim ve taslak korunur', async ({ page }) => {
  await page.goto(url)
  const input = page.getByLabel('Yalın')
  const area = page.getByLabel('Not')
  const unit = page.getByLabel('Birim')
  await area.fill('Geçici not')
  await unit.selectOption('Kutu')
  await input.focus()
  const first = await input.elementHandle()
  await page.keyboard.type('x')
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await expect(input).toHaveAccessibleDescription('Düzeltin')
  expect(await input.evaluate((el, previous) => el === previous, first)).toBe(true)
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('x')
  await page.keyboard.type('y')
  await expect(input).toHaveValue('xy')
  await expect(input).toBeFocused()
  await expect(input).not.toHaveAttribute('aria-invalid')
  expect(await input.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(2)
  await expect(area).toHaveValue('Geçici not')
  await expect(unit).toHaveValue('Kutu')

  const group = page.getByLabel('Gruplu')
  await group.focus()
  await page.keyboard.type('12')
  await expect(group).toHaveValue('12')
  await expect(group).toHaveAccessibleDescription('A B Numara')
  await group.clear()
  await expect(group).toBeFocused()
  await expect(group).toHaveAccessibleDescription('A B')
})

test('dış Field: etiket, zorunluluk, birim, açıklama ve yerleşik geçerlilik birlikte çalışır', async ({
  page,
}) => {
  await page.goto(url)
  const form = page.locator('form')
  const amount = page.locator('[name="amount"]')
  const due = page.locator('[name="date"]')
  await expect(amount).toHaveAccessibleName('Bedel')
  await expect(amount).toHaveAccessibleDescription('₺ Belge tutarı Vergi dahil')
  await expect(due).toHaveAccessibleName('Vade')
  await expect(due).toHaveId('due')
  for (const control of [amount, due]) {
    expect(await control.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true)
  }
  await page.getByText('Bedel', { exact: false }).first().click()
  await expect(amount).toBeFocused()
  await amount.fill('12,')
  await amount.press('Tab')
  await expect(amount).toHaveAttribute('aria-invalid', 'true')
  await expect(amount).toHaveAccessibleName('Bedel')
  await expect(amount).toHaveAccessibleDescription(/Vergi dahil.*geçerli bir sayı/)
  await expect(amount).toHaveValue('12,')
  await due.fill('290224')
  await due.press('Tab')
  await expect(due).toHaveValue('29.02.2024')
  expect(await form.evaluate((el: HTMLFormElement) => el.checkValidity())).toBe(false)
  await amount.fill('0,00')
  await expect(amount).not.toHaveAttribute('aria-invalid')
  expect(await form.evaluate((el: HTMLFormElement) => el.checkValidity())).toBe(true)
  expect(await form.evaluate((el: HTMLFormElement) => Object.fromEntries(new FormData(el)))).toEqual({
    amount: '0,00',
    date: '29.02.2024',
  })
})

test('gizli sütunlar ekranda, CSV, kopya ve baskıda açılmaz; seçimle geri gelir', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text
        },
      },
    })
  })
  await page.goto(url + '?columns')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.getByText('Görünür sütun yok')).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/KAPALI-27|AÇIK-41/)
  await expect(button('CSV')).toHaveCount(0)
  await expect(button('Kopyala')).toHaveCount(0)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('body')).not.toContainText(/KAPALI-27|AÇIK-41/)
  await page.emulateMedia({ media: 'screen' })

  await button('Sütunlar').click()
  await expect(button('Uygula')).toBeDisabled()
  await page.getByRole('checkbox', { name: 'İkinci' }).check()
  await button('Uygula').click()
  await expect(page.getByText('AÇIK-41')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('KAPALI-27')
  const file = page.waitForEvent('download')
  await button('CSV').click()
  const csv = await readFile(await (await file).path(), 'utf8')
  expect(csv).toContain('AÇIK-41')
  expect(csv).not.toMatch(/Birinci|KAPALI-27/)
  await button('Kopyala').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', 'İkinci\nAÇIK-41')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('body')).toContainText('AÇIK-41')
  await expect(page.locator('body')).not.toContainText('KAPALI-27')
})

test('sütunsuz durumdan dönünce önceki satır seçimi başka bir kayda uygulanmaz', async ({ page }) => {
  await page.goto(url + '?selection')
  const next = page.getByRole('button', { name: 'Sonraki durum' })
  const selection = page.locator('tbody input[type=checkbox]')
  await selection.check()
  await expect(selection).toBeChecked()
  await next.click()
  await expect(page.getByText('Görünür sütun yok')).toBeVisible()
  await next.click()
  await expect(page.getByRole('cell', { name: 'Sonraki', exact: true })).toBeVisible()
  await expect(selection).not.toBeChecked()
})

for (const mode of ['classic', 'wide']) {
  test(`${mode}: yoğunluk boyutları değiştirmez, dar kapsam taşmaz`, async ({ page }) => {
    await page.goto(url + (mode === 'wide' ? '?mode=wide' : ''))
    await expect(page.getByLabel('Yalın')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 720 })
      const values = await page.locator('main').evaluate((el) => {
        const css = getComputedStyle(el)
        return {
          nav: css.getPropertyValue('--nav-row').trim(),
          padding: css.getPropertyValue('--row-padding').trim(),
          heights: [...el.querySelectorAll('button')].slice(-3).map((b) => b.offsetHeight),
          width: document.documentElement.scrollWidth,
        }
      })
      expect(values.nav).toBe(mode === 'wide' ? '36px' : '30px')
      expect(values.padding).toBe(mode === 'wide' ? '12px' : '8px')
      expect(values.heights).toEqual([24, 27, 36])
      expect(values.width).toBeLessThanOrEqual(width)
    }
  })
}
