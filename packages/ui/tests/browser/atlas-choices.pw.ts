import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, test, type Page } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let url: string
let serverMarkup: string

test.beforeAll(async () => {
  server = await createServer({
    configFile: false,
    root: import.meta.dirname,
    cacheDir: '../../node_modules/.vite-atlas-choices',
    server: { host: '127.0.0.1', port: 0 },
    plugins: [
      {
        name: 'atlas-choices-ssr',
        async transformIndexHtml(html, context) {
          if (!context.originalUrl?.includes('hydrate')) return html
          const { Fixture } = await context.server!.ssrLoadModule('./atlas-choices.tsx')
          serverMarkup = renderToString(
            createElement(Fixture, { params: new URLSearchParams('view=layout') }),
          )
          return html.replace('<main id="root"></main>', '<main id="root">' + serverMarkup + '</main>')
        },
      },
    ],
  })
  await server.listen()
  url = server.resolvedUrls!.local[0] + 'atlas-choices.html'
})

test.afterAll(async () => {
  await server?.close()
})

async function values(page: Page, name: string) {
  return page
    .locator('form')
    .evaluate((form: HTMLFormElement, key) => new FormData(form).getAll(key), name)
}

async function valid(page: Page) {
  return page.locator('form').evaluate((form: HTMLFormElement) => form.checkValidity())
}

test('doğal grup ve anahtar: klavye, sıfır değeri, ana denetime ref ve sıfırlama', async ({ page }) => {
  await page.goto(url + '?view=fields')
  const radio = page.getByRole('radio', { name: 'İzmir' })
  const toggle = page.getByRole('switch', { name: 'Bildirim' })
  await expect(page.getByRole('radiogroup', { name: 'Şehir' })).toHaveAccessibleDescription(
    'Birini seçin',
  )
  await expect(page.getByRole('radio', { name: 'Kilitli' })).toBeDisabled()
  for (const control of [radio, toggle]) {
    expect(await control.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true)
  }
  await page.getByRole('button', { name: 'Şehre git' }).click()
  await expect(radio).toBeFocused()
  await radio.press('Space')
  expect(await values(page, 'city')).toEqual(['0'])
  await radio.press('ArrowDown')
  await expect(page.getByRole('radio', { name: 'Iğdır' })).toBeChecked()
  expect(await values(page, 'city')).toEqual(['east'])
  await page.getByRole('button', { name: 'Anahtara git' }).click()
  await expect(toggle).toBeFocused()
  await toggle.press('Space')
  await expect(toggle).toBeChecked()
  expect(await values(page, 'alerts')).toEqual(['on'])
  await page.getByRole('button', { name: 'Sıfırla', exact: true }).click()
  expect(await values(page, 'city')).toEqual([])
  await expect(toggle).not.toBeChecked()
})

test('dosya seçimi hata değişiminden etkilenmez, temizleme olayı ve iptal edilen sıfırlama çalışır', async ({
  page,
}) => {
  await page.goto(url + '?view=fields')
  const file = page.locator('#file')
  const pass = page.locator('#pass')
  await page.getByRole('button', { name: 'Dosyaya git' }).click()
  await expect(file).toBeFocused()
  await expect(file).toHaveAccessibleName('Dosya')
  const files = ['Belge.pdf', 'İkinci.pdf'].map((name) => ({
    name,
    mimeType: 'application/pdf',
    buffer: Buffer.from(name),
  }))
  await file.setInputFiles(files)
  await expect(page.getByTestId('file-count')).toHaveText('2')
  await pass.fill('x')
  await expect(file).toHaveAccessibleDescription('Kontrol edin')
  expect(
    await file.evaluate((node: HTMLInputElement) => Array.from(node.files ?? [], (f) => f.name)),
  ).toEqual(files.map((f) => f.name))
  await page.getByRole('button', { name: 'Dosya seçimini temizle' }).click()
  await expect(file).toBeFocused()
  await expect(page.getByTestId('file-count')).toHaveText('0')
  expect(await file.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true)
  await file.setInputFiles(files)
  await page.getByRole('button', { name: 'Sıfırlamayı değiştir' }).click()
  await page.getByRole('button', { name: 'Sıfırla', exact: true }).click()
  await expect(page.getByText('Belge.pdf, İkinci.pdf')).toBeVisible()
  await page.getByRole('button', { name: 'Sıfırlamayı değiştir' }).click()
  await page.getByRole('button', { name: 'Sıfırla', exact: true }).click()
  await expect(page.getByText('Belge.pdf, İkinci.pdf')).toHaveCount(0)
  await expect(file).toHaveValue('')
})

test('parolayı göster/gizle aynı düğümü, odağı, seçimi ve taslağı korur', async ({ page }) => {
  await page.goto(url + '?view=fields')
  const pass = page.locator('#pass')
  await page.getByRole('button', { name: 'Parolaya git' }).click()
  await expect(pass).toBeFocused()
  const first = await pass.elementHandle()
  await page.keyboard.type('x')
  await expect(pass).toHaveAccessibleDescription('Güçlü olmalı Kısa')
  await page.keyboard.type('1234')
  await expect(pass).toHaveAccessibleDescription('Güçlü olmalı')
  await pass.evaluate((node: HTMLInputElement) => node.setSelectionRange(1, 3))
  await page.getByRole('button', { name: 'Parolayı göster' }).click()
  await expect(pass).toBeFocused()
  await expect(pass).toHaveAttribute('type', 'text')
  await expect(pass).toHaveAttribute('autocomplete', 'new-password')
  expect(
    await pass.evaluate(
      (node: HTMLInputElement, previous) => [node === previous, node.selectionStart, node.selectionEnd],
      first,
    ),
  ).toEqual([true, 1, 3])
  await pass.press('Tab')
  const hide = page.getByRole('button', { name: 'Parolayı gizle' })
  await expect(hide).toBeFocused()
  await hide.press('Enter')
  await expect(pass).toHaveAttribute('type', 'password')
  expect(await values(page, 'pass')).toEqual(['x1234'])
  await page.getByRole('button', { name: 'Parolayı göster' }).click()
  await page.getByRole('button', { name: 'Sıfırla', exact: true }).click()
  await expect(pass).toHaveAttribute('type', 'password')
  await expect(pass).toHaveValue('')
})

test('çoklu seçimde arama bir seçim değildir: zorunluluk, Türkçe eşleşme, Escape, silme ve dış form', async ({
  page,
}) => {
  await page.goto(url + '?view=multi')
  const input = page.getByRole('combobox', { name: 'Bölgeler' })
  await page.getByRole('button', { name: 'Aramaya git' }).click()
  await expect(input).toBeFocused()
  await expect(input).toHaveAccessibleDescription('Şehir adı')
  expect(await valid(page)).toBe(false)
  await input.fill('bulunamaz')
  await expect(page.getByText('Sonuç bulunamadı')).toBeVisible()
  await expect(input).not.toHaveAttribute('aria-activedescendant')
  expect(await valid(page)).toBe(false)
  expect(await values(page, 'regions')).toEqual([])
  await input.fill('IGDIR')
  await expect(page.getByRole('option')).toHaveCount(1)
  await input.press('Enter')
  await expect(page.getByRole('option', { name: 'Iğdır' })).toHaveAttribute('aria-selected', 'true')
  expect(await valid(page)).toBe(true)
  await input.fill('izmir')
  await page.getByRole('option', { name: 'İzmir' }).click()
  await expect(input).toBeFocused()
  expect(await values(page, 'regions')).toEqual(['east', '0'])
  await input.press('Escape')
  await expect(input).toHaveValue('')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByTestId('escape')).toHaveText('0')
  await input.press('Backspace')
  expect(await values(page, 'regions')).toEqual(['east'])
  await page.getByRole('button', { name: 'Seçimi kaldır: Iğdır' }).click()
  await expect(input).toBeFocused()
  expect(await valid(page)).toBe(false)
  await input.fill('İzmir')
  await input.press('Tab')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('button', { name: 'Hata değiştir' }).click()
  await expect(input).toHaveValue('İzmir')
  await expect(input).toHaveAccessibleDescription('Düzeltin')
  expect(await values(page, 'regions')).toEqual([])
  await page.getByRole('button', { name: 'Sıfırla' }).click()
  await expect(input).toHaveValue('')
})

test('10.004 sonuç: son öğeye klavye ve sayfa denetimleriyle ulaşıp 40 seçeneği aşmaz', async ({
  page,
}) => {
  await page.goto(url + '?view=multi')
  const input = page.getByRole('combobox')
  const options = page.getByRole('option')
  await expect(options).toHaveCount(0)
  await input.focus()
  await expect(options).toHaveCount(40)
  await expect(options.first()).toHaveAttribute('aria-setsize', '10004')
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', 'many-list-1')
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', 'many-list-3')
  await input.press('End')
  await expect(input).toHaveAttribute('aria-activedescendant', 'many-list-10003')
  await expect(options.last()).toHaveAttribute('aria-posinset', '10004')
  await expect(options.last()).toBeInViewport()
  await input.press('Enter')
  expect(await values(page, 'regions')).toEqual(['key-9999'])
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', 'many-list-1')
  await input.press('ArrowUp')
  await expect(input).toHaveAttribute('aria-activedescendant', 'many-list-10003')
  await input.press('Home')
  await input.press('PageDown')
  await expect(options.first()).toHaveAttribute('aria-posinset', '41')
  await page.getByRole('button', { name: 'Sonraki sayfa' }).click()
  await expect(input).toBeFocused()
  await expect(options.first()).toHaveAttribute('aria-posinset', '81')
  await input.press('PageUp')
  await expect(options.first()).toHaveAttribute('aria-posinset', '41')
  await page.getByRole('button', { name: 'Seçimi temizle' }).click()
  await expect(input).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('[role=option]')).toHaveCount(0)
  expect(await values(page, 'regions')).toEqual([])
})

test('kontrollü tüketici isteği reddedebilir; kilitli, kayıp ve devre dışı değerler ayrıdır', async ({
  page,
}) => {
  await page.goto(url + '?view=fixed')
  const fixed = page.getByRole('combobox', { name: 'Sabit' })
  await fixed.focus()
  await page.getByRole('option', { name: 'Iğdır' }).click()
  await expect(page.getByTestId('last')).toHaveText('0,east')
  expect(await values(page, 'fixed')).toEqual(['0'])
  await fixed.press('Escape')
  const draft = page.getByRole('combobox', { name: 'Taslak' })
  await draft.press('Backspace')
  expect(await values(page, 'draft')).toEqual(['locked', 'gone'])
  await draft.press('Backspace')
  await draft.press('Backspace')
  expect(await values(page, 'draft')).toEqual(['locked'])
  await draft.press('Escape')
  await page.getByRole('button', { name: 'Sıfırla' }).click()
  await expect.poll(() => values(page, 'draft')).toEqual(['locked', 'gone', '0'])
  const readOnly = page.getByRole('combobox', { name: 'Salt' })
  await readOnly.press('ArrowDown')
  await readOnly.press('Backspace')
  await expect(readOnly).toHaveAttribute('aria-expanded', 'false')
  expect(await values(page, 'readonly')).toEqual(['0'])
  expect(await values(page, 'disabled')).toEqual([])
  const toggle = page.getByRole('switch', { name: 'Kilitli anahtar' })
  await toggle.click()
  await expect(toggle).toBeChecked()
  expect(await values(page, 'read-only-switch')).toEqual(['on'])
  expect(await values(page, 'disabled-switch')).toEqual([])
  for (const name of ['Kilitli şehir', 'Sabit şehir']) {
    const group = page.getByRole('radiogroup', { name })
    await group.getByRole('radio', { name: 'Iğdır' }).click()
    await expect(group.getByRole('radio', { name: 'İzmir' })).toBeChecked()
  }
  await expect(page.getByTestId('last')).toHaveText('east')
  const pass = page.locator('[name="fixed-pass"]')
  await pass.fill('deneme')
  await expect(page.getByTestId('last')).toHaveText('deneme')
  await expect(pass).toHaveValue('sabit')
})

test('akordeon odağı kilitli bölümü atlar; gizli ilk zorunlu alan açılır ve taslaklar korunur', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(url + '?view=accordion')
  const first = page.getByRole('button', { name: 'İlk' })
  const last = page.getByRole('button', { name: 'Son' })
  await first.press('ArrowDown')
  await expect(last).toBeFocused()
  await last.press('ArrowDown')
  await expect(first).toBeFocused()
  await first.press('End')
  await expect(last).toBeFocused()
  await last.press('Home')
  await expect(first).toBeFocused()
  const save = page.getByRole('button', { name: 'Kaydet' })
  await save.click()
  const a = page.locator('[name="a"]')
  const b = page.locator('[name="b"]')
  await expect(a).toBeFocused()
  await a.fill('Taslak')
  await first.press('Space')
  await expect(a).toBeHidden()
  await save.click()
  await expect(b).toBeFocused()
  await b.fill('Kayıt')
  await first.click()
  await expect(a).toHaveValue('Taslak')
  await expect(b).toBeHidden()
  await save.click()
  await expect(page.getByText('Gönderildi')).toBeVisible()
  await page.getByRole('button', { name: 'İki' }).click()
  await expect(page.getByRole('region', { name: 'Bir' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'İki' })).toBeVisible()
  expect(errors).toEqual([])
})

for (const wide of [false, true]) {
  test(
    (wide ? 'Ferah' : 'Klasik') + ': dar ve geniş yerleşim, büyütülmüş metin, ilerleme ve gizli etiket',
    async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 880 })
      await page.goto(url + '?view=layout' + (wide ? '&wide&lang=en-US' : ''))
      await expect(page.getByText(wide ? '25%' : '%25', { exact: true })).toBeVisible()
      await expect(page.getByRole('progressbar', { name: 'İçe aktarım' })).toHaveAttribute('value', '1')
      await expect(page.getByRole('progressbar', { name: 'Bekliyor' })).not.toHaveAttribute('value')
      const accordion = page.getByRole('button', { name: 'Ayrıntılar' })
      await expect(accordion).toHaveCSS('min-height', wide ? '36px' : '30px')
      await expect(page.getByLabel('Parola', { exact: true })).toHaveCSS('min-height', '36px')
      await expect(page.locator('[data-field-width="medium"]')).toHaveCSS('width', '416px')
      await expect(page.getByRole('button', { name: 'Yalnız okura' }).locator('span')).toHaveCSS(
        'width',
        '1px',
      )
      const link = page.getByRole('link', { name: 'Yardım' })
      await link.focus()
      await expect(link.locator('..')).toHaveCSS('position', 'static')
      await page.setViewportSize({ width: 320, height: 640 })
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '150%'
      })
      await page.getByRole('combobox').focus()
      await expect(page.getByRole('option')).toHaveCount(2)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
        true,
      )
      await expect(page.getByRole('option').last()).toHaveCSS('min-height', wide ? '36px' : '30px')
    },
  )
}

test('sunucuda üretilmiş kimlikleri istemci devralır, ilk etkileşimde yeniden kurmaz', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(url + '?view=layout&hydrate')
  const input = page.getByRole('combobox')
  await expect(input).toHaveId(serverMarkup.match(/<input [^>]*id="([^"]+)"[^>]*role="combobox"/)![1])
  await input.press('ArrowDown')
  await expect(page.getByRole('option')).toHaveCount(2)
  expect(errors).toEqual([])
})

test('altta yer yoksa menü yukarı açılır; IME onayı seçim yapmaz, Home metinde gezinir', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 340 })
  await page.goto(url + '?view=multi')
  const input = page.getByRole('combobox')
  await page.locator('form').evaluate((node) => {
    node.style.height = '205px'
  })
  await input.focus()
  const list = page.getByRole('listbox')
  await expect(list).toBeInViewport()
  expect(await list.evaluate((node) => node.getBoundingClientRect().bottom)).toBeLessThan(
    await input.evaluate((node) => node.getBoundingClientRect().top),
  )
  await page.getByRole('option', { name: 'Kilitli' }).click({ force: true })
  expect(await values(page, 'regions')).toEqual([])
  await input.fill('izmir')
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  expect(await values(page, 'regions')).toEqual([])
  await input.press('Home')
  expect(await input.evaluate((node: HTMLInputElement) => node.selectionStart)).toBe(0)
  await input.press('Enter')
  expect(await values(page, 'regions')).toEqual(['0'])
  await input.press('Escape')
  await page.getByRole('button', { name: 'İptal kipini değiştir' }).click()
  await page.getByRole('button', { name: 'Sıfırla' }).click()
  expect(await values(page, 'regions')).toEqual(['0'])
  await page.getByRole('button', { name: 'İptal kipini değiştir' }).click()
  await page.getByRole('button', { name: 'Sıfırla' }).click()
  await expect.poll(() => values(page, 'regions')).toEqual([])
})

test('kontrol boyutu, etiket varken de 24 / 27 / 36 pikseldir', async ({ page }) => {
  await page.goto(url + '?view=sizes')
  const sizes = page.getByRole('combobox')
  await expect(sizes).toHaveCount(3)
  expect(
    await sizes.evaluateAll((nodes) => nodes.map((node) => node.parentElement!.offsetHeight)),
  ).toEqual([24, 27, 36])
  for (const input of await sizes.all()) await expect(input).toBeDisabled()
})
