import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let url: string

test.beforeAll(async () => {
  server = await createServer({
    configFile: false,
    root: import.meta.dirname,
    server: { host: '127.0.0.1', port: 0, hmr: false },
  })
  await server.listen()
  url = server.resolvedUrls!.local[0] + 'output-races.html'
})
test.afterAll(async () => {
  await server?.close()
})

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const json = async (page: Page, id: string) => JSON.parse((await page.getByTestId(id).textContent())!)
const dispatch = (page: Page, event: string) =>
  page.evaluate((name) => window.dispatchEvent(new Event(name)), event)
async function csv(page: Page) {
  const download = page.waitForEvent('download')
  await button(page, 'CSV').click()
  return (await readFile(await (await download).path(), 'utf8')).trim()
}

test('sonradan gelen kontrollü seçim CSV’yi sınırlar, kip kapatılınca bir kez temizlenir', async ({
  page,
}) => {
  await page.goto(url)
  const toggle = button(page, 'Satır seç')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'A seç').click()
  expect(await csv(page)).toBe('"Kod";"Ad"\r\n"A";"Ortak"')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('changes')).toHaveText('[]')
  expect(await json(page, 'outputs')).toMatchObject([{ scope: 'selected', rowKeys: ['A'] }])
  await toggle.click()
  await expect(page.getByTestId('changes')).toHaveText('[[]]')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('sahibi temizlemeyi kabul edene kadar seçim kapsamı genişlemez', async ({ page }) => {
  await page.goto(url + '?selected&hold')
  await button(page, 'Satır seç').click()
  await expect(page.getByTestId('changes')).toHaveText('[[]]')
  expect(await csv(page)).toBe('"Kod";"Ad"\r\n"A";"Ortak"')
})

test('düzenleyicide şemadan çıkıp geri dönen gizli sütun CSV’ye eklenmez', async ({ page }) => {
  await page.goto(url)
  await button(page, 'Sütunlar').click()
  const dialog = page.getByRole('dialog')
  const hidden = dialog.getByRole('checkbox', { name: 'Özel' })
  await expect(hidden).not.toBeChecked()
  await dispatch(page, 'schema')
  await expect(hidden).toHaveCount(0)
  await dialog.getByRole('checkbox', { name: 'Ad' }).uncheck()
  await dispatch(page, 'schema')
  await expect(hidden).toBeVisible()
  await button(page, 'Uygula').click()
  expect(await csv(page)).toBe('"Kod"\r\n"A"\r\n"B"')
  expect(await json(page, 'outputs')).toMatchObject([{ columnIds: ['code'] }])
})

test('taslak sırası değiştiğinde bile dokunulmayan görünürlük sahibini izler', async ({ page }) => {
  await page.goto(url)
  await button(page, 'Sütunlar').click()
  await button(page, 'Ad yukarı').click()
  await dispatch(page, 'hide')
  await expect(page.getByRole('checkbox', { name: 'Ad' })).not.toBeChecked()
  await button(page, 'Uygula').click()
  expect(await csv(page)).toBe('"Kod"\r\n"A"\r\n"B"')
})

test('pano izni reddedilince girişim metni bir kez sunulur, izin listesi daralınca pencere kapanır', async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === 'chromium') {
    // Exercise a real denied write, without replacing navigator.clipboard.
    await context.grantPermissions([], { origin: new URL(url).origin })
  } else {
    // These engines do not expose Chromium’s clipboard-write permission.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
      })
    })
  }
  await page.goto(url + '?selected')
  if (browserName === 'chromium') {
    expect(
      await page.evaluate(
        async () =>
          (await navigator.permissions.query({ name: 'clipboard-write' as PermissionName })).state,
      ),
    ).toBe('denied')
  }
  await button(page, 'Kopyala').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('textarea')).toHaveValue('Kod\tAd\nA\tOrtak')
  await expect(dialog.locator('textarea')).toBeFocused()
  await dispatch(page, 'restrict')
  await expect(page.getByTestId('policy')).toHaveText('Dar')
  await expect(dialog).toHaveCount(0)
  expect(await json(page, 'outputs')).toMatchObject([
    { kind: 'copy', scope: 'selected', rowKeys: ['A'] },
  ])
  await button(page, 'Kopyala').click()
  await expect(dialog.locator('textarea')).toHaveValue('Kod\nA')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(await json(page, 'outputs')).toHaveLength(2)
})

for (const change of ['Seçimi temizle', 'B seç', 'Adı değiştir', 'İzinleri daralt']) {
  test('gecikmiş pano reddi eski veya farklı kapsamı açmaz: ' + change, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: (text: string) => {
            document.body.dataset.written = text
            return new Promise<void>((_, reject) =>
              window.addEventListener(
                'deny',
                () => reject(new DOMException('Denied', 'NotAllowedError')),
                { once: true },
              ),
            )
          },
        },
      })
    })
    const same = change === 'B seç'
    await page.goto(url + '?selected' + (same ? '&same' : ''))
    await button(page, 'Kopyala').click()
    await expect(page.locator('body')).toHaveAttribute(
      'data-written',
      same ? 'Ad\nOrtak' : 'Kod\tAd\nA\tOrtak',
    )
    if (change === 'İzinleri daralt') {
      await dispatch(page, 'restrict')
      await expect(page.getByTestId('policy')).toHaveText('Dar')
    } else await button(page, change).click()
    await dispatch(page, 'deny')
    // Let the promise reaction and its React commit finish before checking absence.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await json(page, 'outputs')).toMatchObject([
      { kind: 'copy', scope: 'selected', rowKeys: ['A'] },
    ])
  })
}

for (const mode of ['controlled', 'local', 'hold']) {
  test('son kayıt silinince son geçerli sunucu sayfası bir kez istenir: ' + mode, async ({ page }) => {
    await page.goto(url + '?server&' + mode)
    await expect(page.locator('tbody')).toContainText('C')
    await button(page, 'Bekle').click()
    await expect(page.getByText('Yükleniyor…')).toBeVisible()
    await button(page, 'Hata').click()
    await expect(page.getByRole('alert')).toContainText('İstek başarısız')
    await expect(page.getByTestId('requests')).toHaveText('[]')
    await expect(page.getByTestId('changes')).toHaveText('[]')
    await button(page, 'Son kaydı sil').click()
    await expect(page.getByTestId('requests')).not.toHaveText('[]')
    if (mode !== 'hold') {
      await expect(page.locator('tbody td')).toHaveText(['B', 'A'])
      await expect(page.locator('.pagination')).toContainText('1–2 / 2')
    }
    const requests = await json(page, 'requests')
    expect(requests).toMatchObject([
      { page: 1, size: 2, q: 'ürün', sortId: 'code', dir: -1, filters: { status: 'active' } },
    ])
    expect(await json(page, 'changes')).toEqual(requests)
    if (mode === 'hold') {
      await button(page, 'Geri al').click()
      await expect(page.locator('tbody')).toContainText('C')
      await button(page, 'Son kaydı sil').click()
      await expect.poll(async () => await json(page, 'requests')).toEqual([...requests, ...requests])
    }
  })
}
