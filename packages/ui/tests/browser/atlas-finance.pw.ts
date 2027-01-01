import { test, expect, type Locator } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let url: string

test.beforeAll(async () => {
  server = await createServer({
    configFile: false,
    root: import.meta.dirname,
    cacheDir: '../../node_modules/.vite/atlas-finance',
    optimizeDeps: { entries: ['atlas-finance.html'] },
    server: { host: '127.0.0.1', port: 0 },
  })
  await server.listen()
  url = server.resolvedUrls!.local[0] + 'atlas-finance.html'
})

test.afterAll(async () => {
  await server?.close()
})

const valid = (input: Locator) => input.evaluate((node: HTMLInputElement) => node.validity.valid)

test('dış Field, gerçek ref, hata düzeltme ve iki değer kanalı aynı taslağı kullanır', async ({
  page,
}) => {
  await page.goto(url)
  const form = page.locator('form')
  const amount = page.getByLabel('Belge tutarı')
  const displayed = page.getByTestId('amount')
  await expect(amount).toHaveAccessibleDescription('₺ Belge toplamı Vergi dahil')
  expect(await valid(amount)).toBe(false)
  await expect(displayed).toHaveText('—')
  await page.getByRole('button', { name: 'Tutara git' }).click()
  await expect(amount).toBeFocused()
  const original = await amount.elementHandle()
  await page.keyboard.type('12,')
  await expect(form).toHaveAttribute('data-status', 'incomplete')
  await expect(form).toHaveAttribute('data-parsed', 'null')
  await expect(form).not.toHaveAttribute('data-normalized')
  await amount.press('Tab')
  await expect(amount).toHaveAccessibleDescription(/₺ Belge toplamı Vergi dahil.*geçerli bir sayı/)
  await expect(amount).toHaveAttribute('aria-invalid', 'true')
  await expect(amount).toHaveValue('12,')
  await amount.press('End')
  await page.keyboard.type('50')
  await expect(amount).toBeFocused()
  expect(await amount.evaluate((node, previous) => node === previous, original)).toBe(true)
  expect(await amount.evaluate((node: HTMLInputElement) => node.selectionStart)).toBe(5)
  await expect(form).toHaveAttribute('data-parsed', '12.5')
  await expect(form).toHaveAttribute('data-normalized', '12.50')
  await expect(displayed).toHaveText('12,50 ₺')
  await expect(amount).not.toHaveAttribute('aria-invalid')
  await amount.fill('12,500')
  await expect(form).toHaveAttribute('data-status', 'tooManyDecimals')
  expect(await valid(amount)).toBe(false)
  await page.getByRole('button', { name: 'Türü değiştir' }).click()
  await expect(amount).toHaveValue('12,500')
  expect(await valid(amount)).toBe(true)
  await amount.fill('(9.007.199.254.740.993,050000)')
  await expect(form).toHaveAttribute('data-normalized', '-9007199254740993.050000')
  await expect(form).toHaveAttribute('data-parsed', 'null')
  expect(await valid(amount)).toBe(true)
  await expect(displayed).toHaveText('(9.007.199.254.740.993,050000 ₺)')
  await page.getByRole('button', { name: 'Birimi değiştir' }).click()
  await page.getByRole('button', { name: 'Tutara git' }).click()
  await expect(amount).toBeFocused()
  await expect(amount).toHaveAccessibleDescription('Belge toplamı Vergi dahil')
  await amount.clear()
  await expect(form).toHaveAttribute('data-status', 'empty')
  await expect(displayed).toHaveText('—')
  await amount.fill('0')
  await expect(form).toHaveAttribute('data-status', 'valid')
  await expect(form).toHaveAttribute('data-parsed', '0')
  await expect(displayed).toHaveText('0,00 ₺')
  await page.getByLabel('Vade').fill('290224')
  await page.getByLabel('Vade').press('Tab')
  expect(await form.evaluate((el: HTMLFormElement) => el.checkValidity())).toBe(true)
  expect(await form.evaluate((el: HTMLFormElement) => Object.fromEntries(new FormData(el)))).toEqual({
    amount: '0',
    date: '29.02.2024',
    qty: '0',
  })
})

test('eski alan kayıplı sayıyı engeller, kesin alan kesir sınırını yuvarlamaz', async ({ page }) => {
  await page.goto(url)
  const legacy = page.getByLabel('Eski sayı')
  await legacy.fill('9007199254740993')
  expect(await valid(legacy)).toBe(false)
  await legacy.fill('1,2345')
  expect(await valid(legacy)).toBe(true)
  await legacy.fill('1,23456')
  expect(await valid(legacy)).toBe(false)
  const yen = page.getByLabel('Yen')
  await yen.fill('0,0')
  expect(await valid(yen)).toBe(false)
  await yen.fill('0')
  expect(await valid(yen)).toBe(true)
  const rate = page.getByLabel('Yüksek hassasiyetli dönüştürme oranı')
  await rate.fill('-1')
  await rate.press('Tab')
  await expect(rate).toHaveAccessibleDescription('Eksi kabul edilmez')
  await rate.fill('0')
  expect(await valid(rate)).toBe(false)
  await rate.fill('0,' + '0'.repeat(29) + '1')
  expect(await valid(rate)).toBe(true)
  await rate.fill('1,' + '0'.repeat(29) + '1')
  expect(await valid(rate)).toBe(true)
  const tooLarge = '1,' + '0'.repeat(29) + '2'
  await rate.fill(tooLarge)
  await rate.press('Tab')
  await expect(rate).toHaveValue(tooLarge)
  await expect(rate).toHaveAccessibleDescription('En çok 1,' + '0'.repeat(29) + '1 girin.')
  expect(await valid(rate)).toBe(false)
})

for (const en of [false, true]) {
  test(
    (en ? 'en-US' : 'tr-TR') + ': ISO, kısa giriş, hatalı gün, sınırlar ve yerel bugün',
    async ({ page }) => {
      await page.clock.setFixedTime(new Date('2024-02-28T22:01:00Z'))
      await page.goto(url + (en ? '?en' : ''))
      const date = page.getByLabel('Vade')
      const form = page.locator('form')
      const pattern = en ? 'MM/DD/YYYY' : 'GG.AA.YYYY'
      const leap = en ? '02/29/2024' : '29.02.2024'
      await expect(date).toHaveAttribute('placeholder', pattern)
      await page.getByRole('button', { name: 'Tarihe git' }).click()
      await expect(date).toBeFocused()
      for (const text of ['2024-02-29', en ? '022924' : '290224']) {
        await date.fill(text)
        await expect(form).toHaveAttribute('data-iso', '2024-02-29')
        await expect(date).toHaveValue(text)
        await date.press('Tab')
        await expect(date).toHaveValue(leap)
      }
      for (const text of ['2024-02-30', '2023-12-31', '2025-01-01']) {
        await date.fill(text)
        await date.press('Tab')
        await expect(form).not.toHaveAttribute('data-iso')
        await expect(date).toHaveValue(text)
        await expect(date).toHaveAttribute('aria-invalid', 'true')
        expect(await valid(date)).toBe(false)
      }
      await page.locator('.financial-control button').click()
      await expect(date).toHaveValue(leap)
      await expect(form).toHaveAttribute('data-iso', '2024-02-29')
      expect(await valid(date)).toBe(true)
    },
  )
}

for (const mode of ['classic', 'wide']) {
  test(mode + ': en-US para gösterimi dar ve geniş kapsamda taşmaz', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(url + '?en&' + mode)
    const amount = page.getByLabel('Belge tutarı')
    await expect(amount).toHaveAttribute('placeholder', '0.00')
    await expect(amount).toHaveAccessibleDescription('$ Belge toplamı Vergi dahil')
    await amount.fill('(1,234.00)')
    await expect(page.getByTestId('amount')).toHaveText('($1,234.00)')
    await expect(page.getByTestId('number')).toHaveText('-1,234.00')
    await amount.fill('9'.repeat(80) + '.01')
    await expect(page.getByTestId('number')).toHaveText('99' + ',999'.repeat(26) + '.01')
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 820 })
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '20px'
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await expect(page.getByTestId('amount')).toHaveCSS('font-variant-numeric', 'tabular-nums')
    }
    expect(errors).toEqual([])
  })
}
