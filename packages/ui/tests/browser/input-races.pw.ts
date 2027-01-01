import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, test } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let url: string

test.beforeAll(async () => {
  server = await createServer({
    configFile: false,
    root: import.meta.dirname,
    cacheDir: '../../node_modules/.vite/input-races',
    optimizeDeps: { entries: ['input-races.html'] },
    server: { host: '127.0.0.1', port: 0 },
    plugins: [
      {
        name: 'input-races-ssr',
        async transformIndexHtml(html, context) {
          const { Fixture } = await context.server!.ssrLoadModule('./input-races.tsx')
          const markup = renderToString(createElement(Fixture))
          return html.replace('<main id="root"></main>', '<main id="root">' + markup + '</main>')
        },
      },
    ],
  })
  await server.listen()
  url = server.resolvedUrls!.local[0] + 'input-races.html'
})

test.afterAll(async () => {
  await server?.close()
})

test.beforeEach(async ({ page }) => {
  await page.goto(url)
})

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
  expect((await page.consoleMessages()).filter((m) => m.type() === 'error')).toEqual([])
})

for (const simultaneous of [false, true]) {
  test(
    'tarih, odak çıkışı' + (simultaneous ? ' sırasında' : 'ndan sonra') + ' dil değişince korunur',
    async ({ page }) => {
      const input = page.getByLabel('Tarih')
      const form = page.locator('#finance')
      if (simultaneous) await page.getByText('Çıkışta İngilizce').click()
      await input.fill('11022024')
      await input.press('Tab')
      await expect(form).toHaveAttribute('data-iso', '2024-02-11')
      if (!simultaneous) await page.getByText('Dil değiştir').click()
      await expect(input).toHaveAttribute('placeholder', 'MM/DD/YYYY')
      await input.press('Tab')
      await expect(form).toHaveAttribute('data-iso', '2024-02-11')
      await expect(input).toHaveValue('11.02.2024')
      await input.fill('11302024')
      await input.press('Tab')
      await expect(form).toHaveAttribute('data-iso', '2024-11-30')
      await expect(input).toHaveValue('11/30/2024')
    },
  )
}

test('dil değişimi, aynı tutarı ne binle çarpar ne de geçersiz tutarı geçerli yapar', async ({
  page,
}) => {
  const input = page.getByLabel('Tutar')
  const form = page.locator('#finance')
  const valid = () => input.evaluate((node: HTMLInputElement) => node.validity.valid)
  await input.fill('1,234')
  await expect(form).toHaveAttribute('data-normalized', '1.234')
  await page.getByText('Dil değiştir').click()
  await input.press('Tab')
  await expect(input).toHaveValue('1,234')
  expect(await valid()).toBe(true)
  await input.fill('1,235')
  expect(await valid()).toBe(false)
  await expect(form).not.toHaveAttribute('data-normalized')
  await page.getByText('Dil değiştir').click()
  expect(await valid()).toBe(false)
  await input.fill('1,236')
  await expect(form).toHaveAttribute('data-normalized', '1.236')
  expect(await valid()).toBe(true)
})

test('devre dışı veya eksik dönem, zorunlu formu boş seçimle engeller', async ({ page }) => {
  const input = page.locator('#period select')
  const state = () =>
    page
      .locator('#period')
      .evaluate((form: HTMLFormElement) => [form.checkValidity(), new FormData(form).get('period')])
  for (const text of ['Dönemi değiştir', 'Liste değiştir']) {
    expect(await state()).toEqual([true, '2024'])
    await page.getByText(text).click()
    await expect(input).toHaveValue('')
    await expect(input).toHaveAccessibleDescription('Seçilen dönem kullanımda değil.')
    expect(await state()).toEqual([false, ''])
    await page.getByText(text).click()
    await expect(input).toHaveValue('2024')
    await expect(input).not.toHaveAttribute('aria-invalid')
  }
  await page.getByText('Dönemi değiştir').click()
  await input.selectOption('2025')
  expect(await state()).toEqual([true, '2025'])
})

test('liste yenilenirken etiket, Backspace ve temizleme yalnız açık seçimleri kaldırır', async ({
  page,
}) => {
  const list = page.getByText('Liste değiştir')
  const input = page.getByRole('combobox', { name: 'Bölgeler' })
  const clear = page.getByRole('button', { name: 'Seçimi temizle' })
  const keys = () =>
    page.locator('#multi').evaluate((form: HTMLFormElement) => new FormData(form).getAll('region'))
  await list.click()
  await expect(page.getByRole('button', { name: 'Seçimi kaldır: locked' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Seçimi kaldır: a' }).click()
  await input.press('Backspace')
  expect(await keys()).toEqual(['b', 'locked'])
  await clear.click()
  await expect(clear).toHaveCount(0)
  await input.press('Backspace')
  await input.press('Escape')
  await list.click()
  expect(await keys()).toEqual(['locked'])
  await expect(input).toHaveAccessibleDescription('Seçilenler: İzmir')
  await page.getByText('Kilidi aç').click()
  await list.click()
  await clear.click()
  expect(await keys()).toEqual([])
})
