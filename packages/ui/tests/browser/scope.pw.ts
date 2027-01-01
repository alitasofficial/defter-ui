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
  url = server.resolvedUrls!.local[0] + 'scope.html'
})

test.afterAll(async () => {
  await server?.close()
})

test('tek sayfada ortak tercih, son abone ayrılana kadar kalır', async ({ page }) => {
  await page.goto(url)
  await page.getByRole('button', { name: 'A classic' }).click()
  await expect(page.getByRole('button', { name: 'B wide' })).toBeVisible({ timeout: 1800 })
  await page.getByText('Kaldır').click()
  await expect(page.locator('body')).toHaveClass('wide')
  await page.getByRole('button', { name: 'B wide' }).click()
  await expect(page.locator('body')).toHaveClass('classic')
})

test('yerel HTML kapsamını pencereye aktarır', async ({ page }) => {
  await page.goto(url)
  await page.getByRole('button', { name: 'Katmanı aç' }).click()
  const match = await page
    .getByRole('dialog')
    .evaluate((el) =>
      ['--row-padding', '--nav-row', '--color-text'].map((key) =>
        getComputedStyle(el).getPropertyValue(key).trim(),
      ),
    )
  expect(match).toEqual(['12px', '36px', '#114400'])
})
test('Escape ve programlı kapatma odağı açana döndürür', async ({ page }) => {
  await page.goto(url)
  const opener = page.getByRole('button', { name: 'Katmanı aç' })
  for (const keyboard of [true, false]) {
    await opener.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('Örnek alan')).toBeFocused()
    if (keyboard) await page.keyboard.press('Escape')
    else await page.getByText('Vazgeç').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(opener).toBeFocused({ timeout: 1500 })
  }
})
