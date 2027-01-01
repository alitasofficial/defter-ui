import { test, expect, type Locator } from '@playwright/test'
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
  url = server.resolvedUrls!.local[0] + 'atlas-rows.html'
})

test.afterAll(async () => {
  await server?.close()
})

async function paste(input: Locator, text: string) {
  return input.evaluate((element, data) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', data)
    const event = new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true })
    // Firefox does not accept clipboardData in the event initializer.
    if (event.clipboardData?.getData('text/plain') !== data)
      Object.defineProperty(event, 'clipboardData', { value: clipboardData })
    return !element.dispatchEvent(event)
  }, text)
}

test('eski formda Enter gönderir, Alt+ok ve ekleme/silme odağı korunur', async ({ page }) => {
  await page.goto(url + '?legacy')
  const code = page.getByLabel('Kod 1')
  const other = page.getByLabel('Kod 2')
  await code.press('Enter')
  await expect(page.getByTestId('submits')).toHaveText('1')
  expect(await paste(code, 'a\tb')).toBe(false)
  await other.fill('Sandık')
  const id = await other.getAttribute('id')
  await page.getByLabel('Tutar 1').press('Alt+ArrowDown')
  await expect(page.getByLabel('Tutar 2')).toBeFocused()
  await page.keyboard.press('Control+Enter')
  await expect(page.getByLabel('Kod 3')).toBeFocused()
  await page.keyboard.press('Alt+ArrowUp')
  await expect(other).toBeFocused()
  const remove = page.getByRole('button', { name: 'Kalemler · 1. satırı sil' })
  await remove.click()
  await expect(other).toBeFocused()
  await expect(other).toHaveId(id!)
  await expect(other).toHaveValue('Sandık')
  await remove.click()
  await remove.click()
  await expect(page.getByRole('button', { name: 'Satır ekle' })).toBeFocused()
  await expect(page.getByTestId('submits')).toHaveText('1')
})

test('seri giriş iki yönde kilitleri ve yardımcı eylemleri atlar; son hücre formu göndermez', async ({
  page,
}) => {
  await page.goto(url + '?fast&skip')
  const amount = page.getByLabel('Tutar 1')
  await page.getByLabel('Kod 1').press('Enter')
  await expect(amount).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Kod 2')).toBeFocused()
  await page.keyboard.press('Shift+Enter')
  await expect(amount).toBeFocused()
  await page.keyboard.press('Alt+ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Tutar 2')).toBeFocused()
  await expect(page.getByTestId('changes')).toHaveText('0')
  await expect(page.getByTestId('submits')).toHaveText('0')
})

test('çok satırlı kontrolün Enter ve yapıştırmasına, önlenmiş olaya ve IME girişine karışmaz', async ({
  page,
}) => {
  await page.goto(url + '?fast&other&prevent')
  const note = page.getByLabel('Açıklama 1')
  await note.fill('A')
  await note.press('Enter')
  await expect(note).toHaveValue('A\n')
  expect(await paste(note, 'a\tb\nc\td')).toBe(false)
  const code = page.getByLabel('Kod 1')
  await code.press('Enter')
  await expect(code).toBeFocused()
  const amount = page.getByLabel('Tutar 1')
  await amount.dispatchEvent('keydown', { key: 'Enter', ctrlKey: true, repeat: true })
  await amount.dispatchEvent('keydown', { key: 'Enter', ctrlKey: true, isComposing: true })
  const select = page.getByLabel('Birim 1')
  expect(
    await select.evaluate((el) =>
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          altKey: true,
          bubbles: true,
          cancelable: true,
        }),
      ),
    ),
  ).toBe(true)
  await expect(page.getByTestId('changes')).toHaveText('0')
})

test('sıralama sabit anahtara bağlı taslağı, denetimi, seçimi ve odağı taşır', async ({ page }) => {
  await page.goto(url + '?fast&sort&keep&max=3&min=1')
  const code = page.getByLabel('Kod 1')
  await code.fill('Çekiç')
  await code.evaluate((node: HTMLInputElement) => node.setSelectionRange(1, 4))
  const before = await code.elementHandle()
  await code.press('F2')
  await expect(page.getByRole('group', { name: 'Kalemler · 1. satır' }).getByLabel('Kod 1')).toHaveValue(
    'Çekiç',
  )
  await expect(code).toBeFocused()
  expect(
    await code.evaluate(
      (node: HTMLInputElement, prev) => [node === prev, node.selectionStart, node.selectionEnd],
      before,
    ),
  ).toEqual([true, 1, 4])
  await expect(page.getByRole('button', { name: 'Kalemler · 1. satırı sil' })).toBeDisabled()
  await code.press('Control+Enter')
  await expect(page.getByLabel('Kod 3')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Satır ekle' })).toBeDisabled()
  await page.keyboard.press('Meta+Enter')
  await expect(page.getByTestId('changes')).toHaveText('2')
  await expect(page.getByLabel('Kod 4')).toHaveCount(0)
  await page.getByRole('button', { name: 'Kalemler · 1. satırı sil' }).click()
  await expect(page.getByLabel('Kod 2')).toBeFocused()
  await page.getByRole('button', { name: 'Kalemler · 2. satırı sil' }).click()
  await expect(code).toBeFocused()
  await expect(page.getByRole('button', { name: 'Kalemler · 1. satırı sil' })).toBeDisabled()
})

test('reddedilen ekleme ve silme daha sonraki sıralamaya odak isteği taşımaz', async ({ page }) => {
  await page.goto(url + '?reject')
  const code = page.getByLabel('Kod 1')
  await code.press('Control+Enter')
  await code.press('F2')
  await expect(
    page.getByRole('group', { name: 'Kalemler · 2. satır' }).getByLabel('Kod 1'),
  ).toBeFocused()
  await page.getByRole('button', { name: 'Kalemler · 1. satırı sil' }).click()
  const amount = page.getByLabel('Tutar 2')
  await amount.press('F2')
  await expect(
    page.getByRole('group', { name: 'Kalemler · 2. satır' }).getByLabel('Tutar 2'),
  ).toBeFocused()
  await expect(page.getByTestId('changes')).toHaveText('2')
})

test('Excel panosu tek değişiklikle satır ekler; düzeltmede hata bağı kalkar, seçim ve açıklama kalır', async ({
  page,
  context,
  browserName,
}) => {
  await page.goto(url + '?fast')
  const input = page.getByLabel('Kod 1')
  const text = '\t1.234,50\r\n"Öğe\t""A"""\t12,\r\nKasa\t\r\n'
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
      origin: new URL(url).origin,
    })
    await page.evaluate((data) => navigator.clipboard.writeText(data), text)
  } else {
    // Real system clipboard without Chromium's permissions API.
    await page.evaluate((data) => {
      const editor = document.createElement('textarea')
      editor.id = 'source'
      document.body.append(editor)
      editor.value = data
      editor.select()
    }, text)
    await page.keyboard.press('Control+c')
    await page.locator('#source').evaluate((editor) => editor.remove())
  }
  await input.focus()
  await page.keyboard.press('Control+v')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  await expect(page.getByLabel('Tutar 1')).toHaveValue('1.234,50')
  await expect(page.getByLabel('Kod 2')).toHaveValue('Öğe\t"A"')
  await expect(page.getByLabel('Kod 3')).toHaveValue('Kasa')
  await expect(page.getByLabel('Tutar 3')).toHaveValue('')
  await expect(page.getByTestId('changes')).toHaveText('1')
  const amount = page.getByLabel('Tutar 2')
  await expect(amount).toHaveValue('12,')
  await expect(amount).toHaveAttribute('aria-invalid', 'true')
  await expect(amount).toHaveAccessibleDescription('₺ Belge tutarı Tutarı tamamlayın.')
  await amount.press('End')
  await page.keyboard.type('5')
  await expect(amount).toBeFocused()
  await expect(amount).toHaveValue('12,5')
  expect(await amount.evaluate((node: HTMLInputElement) => node.selectionStart)).toBe(4)
  await expect(amount).not.toHaveAttribute('aria-invalid')
  await expect(amount).toHaveAccessibleDescription('₺ Belge tutarı')
})

test('hatalı son hücre, bozuk aralık, sınırlar ve yinelenen anahtar hiçbir satırı değiştirmez', async ({
  page,
}) => {
  await page.goto(url + '?fast&max=3&duplicate')
  const code = page.getByLabel('Kod 1')
  await code.focus()
  expect(await paste(code, 'tek değer')).toBe(false)
  await code.evaluate((el) =>
    el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true })),
  )
  await expect(page.getByRole('alert')).toContainText('Pano okunamadı')
  for (const [text, message] of [
    ['İlk\t1\nSon\t!', 'Değerleri kontrol'],
    ['İlk\t1\nSon', 'Eşit genişlikte'],
    ['İlk\t1\t2', 'sınırını aşıyor'],
    ['İlk\nB\nC\nD', 'sınırını aşıyor'],
    ['İlk\nB\nC', 'benzersiz'],
  ]) {
    expect(await paste(code, text)).toBe(true)
    await expect(page.getByRole('alert')).toContainText(message)
    await expect(code).toBeFocused()
    await expect(code).toHaveValue('A')
    await expect(page.getByLabel('Tutar 2')).toHaveValue('3,25')
    await expect(page.getByTestId('changes')).toHaveText('0')
  }
  await code.press('Control+Enter')
  await expect(page.getByRole('alert')).toContainText('benzersiz')
  await expect(page.getByTestId('changes')).toHaveText('0')
  expect(await paste(code, 'Yeni\t0\nB\t1,00')).toBe(true)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByTestId('changes')).toHaveText('1')
  await expect(code).toHaveValue('Yeni')
})

for (const [lock, density] of [
  ['lock', 'classic'],
  ['disabled', 'wide'],
]) {
  test('kilitli bir hücre tüm aralığı durdurur; dar ekranda taşma yok: ' + density, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 760 })
    await page.goto(url + '?fast&long&' + lock + '&' + density)
    await page.evaluate(() => (document.documentElement.style.fontSize = '125%'))
    await expect(page.locator('[data-defter-provider]')).toHaveAttribute('data-defter-density', density)
    const input = page.getByLabel('Kod 1')
    await input.focus()
    expect(await paste(input, 'A\t1\nB\t2')).toBe(true)
    const alert = page.getByRole('alert')
    await expect(alert).toContainText('düzenlenemeyen')
    expect(
      await alert.evaluate((node) => {
        const box = node.getBoundingClientRect()
        const row = node.parentElement!.getBoundingClientRect()
        return [box.left - row.left, box.right - row.right]
      }),
    ).toEqual([0, 0])
    await expect(input).toHaveCSS('outline-style', 'solid')
    expect(
      await input.evaluate((node) => Number.parseFloat(getComputedStyle(node).outlineWidth)),
    ).toBeGreaterThan(0)
    await expect(page.getByTestId('changes')).toHaveText('0')
    await expect(page.getByLabel('Tutar 1')).toHaveValue('0')
    await expect(input).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true,
    )
  })
}
