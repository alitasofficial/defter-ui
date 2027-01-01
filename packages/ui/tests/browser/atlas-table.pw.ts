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
  url = server.resolvedUrls!.local[0] + 'atlas-table.html'
})
test.afterAll(async () => {
  await server?.close()
})

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const json = async (page: Page, id: string) => JSON.parse((await page.getByTestId(id).textContent())!)
const report = async (page: Page) =>
  JSON.parse((await page.locator('body').getAttribute('data-result'))!)
async function print(page: Page, before: boolean) {
  await page.evaluate(
    (event) => window.dispatchEvent(new Event(event)),
    before ? 'beforeprint' : 'afterprint',
  )
  await page.emulateMedia({ media: before ? 'print' : 'screen' })
}

test('sunucu: görünüm başına tek istek, yerel kesme ve arama yok; yükleme ve yeniden deneme taslağı korur', async ({
  page,
}) => {
  await page.goto(url + '?server')
  const search = page.getByRole('searchbox')
  const cells = page.locator('tbody td.list-ref')
  await expect(cells).toHaveText(['N-6', 'N-5'])
  await expect(page.locator('.pagination')).toContainText('5–6 / 100000')
  await expect(page.getByLabel('Sayfa başına kayıt').locator('[value=all]')).toHaveCount(0)
  await button(page, 'Filtrele').click()
  expect(await json(page, 'requests')).toEqual([])
  await button(page, 'Sonraki sayfa').click()
  await expect(cells).toHaveText(['N-8', 'N-7'])
  await button(page, 'Numara').click()
  await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending')
  await expect(cells).toHaveText(['N-2', 'N-1'])
  await search.fill('  Taslak… ')
  await expect(cells).toHaveText(['N-2', 'N-1'])
  await page.getByLabel('Tür', { exact: true }).selectOption('Alış')
  await button(page, 'Tarih').click()
  await button(page, 'Bugün').click()
  await page.getByLabel('Sayfa başına kayıt').selectOption('50')
  const requests = await json(page, 'requests')
  expect(requests).toHaveLength(6)
  expect(requests[0]).toMatchObject({ page: 4, size: 2 })
  expect(requests[1]).toMatchObject({ page: 1, sortId: 'id', sort: 0, dir: 1 })
  expect(requests[2]).toMatchObject({ q: '  Taslak… ', page: 1 })
  expect(requests[3]).toMatchObject({ filters: { type: 'Alış' } })
  expect(requests[4]).toMatchObject({ period: 'today', from: '2026-12-27', to: '2026-12-27' })
  expect(requests[5]).toMatchObject({ page: 1, size: 50 })
  const original = await search.elementHandle()
  await button(page, 'Yükle').click()
  await expect(page.getByText('Yükleniyor…')).toBeVisible()
  await expect(button(page, 'CSV')).toBeDisabled()
  await expect(cells).toHaveCount(0)
  await button(page, 'Hata').click()
  await expect(page.getByRole('alert')).toContainText('Sunucuya ulaşılamadı')
  await button(page, 'Yeniden dene').click()
  await expect(cells).toHaveText(['N-2', 'N-1'])
  await expect(search).toHaveValue('  Taslak… ')
  expect(await search.evaluate((el, first) => el === first, original)).toBe(true)
  expect((await json(page, 'requests'))[6]).toEqual(requests[5])
})

test('sunucu: yüklenmemiş seçimi sessizce düşürmez ve sayfayı seçim gibi dışarı aktarmaz', async ({
  page,
}) => {
  await page.goto(url + '?server')
  await page.getByLabel('Kaydı seç · N-6').check()
  await expect(page.getByTestId('selected')).toHaveText('6')
  await button(page, 'Sonraki sayfa').click()
  await expect(page.getByTestId('selected')).toHaveText('6')
  await expect(button(page, 'CSV')).toBeDisabled()
  await expect(button(page, 'Kopyala')).toBeDisabled()
  await expect(page.locator('tfoot')).toHaveCount(0)
  await print(page, true)
  await expect(page.getByRole('table')).toHaveCount(0)
  await print(page, false)
  await button(page, 'Üçüncü sayfa').click()
  await expect(page.getByLabel('Kaydı seç · N-6')).toBeChecked()
  await expect(button(page, 'CSV')).toBeEnabled()
  await button(page, 'Seçimi temizle').click()
  await expect(page.getByTestId('selected')).toHaveText('')
})

test('kimlikler: değişen şemada düzenleyici taslağı, odak, eski ve yeni sütunlar korunur', async ({
  page,
}) => {
  await page.goto(url + '?columns')
  await button(page, 'Sütunlar').click()
  const dialog = page.getByRole('dialog')
  const name = dialog.getByRole('checkbox', { name: 'Başlık' })
  await name.uncheck()
  await button(page, 'Başlık yukarı').press('Enter')
  await expect(name).toBeFocused()
  await page.evaluate(() => window.dispatchEvent(new Event('schema')))
  await expect(dialog.getByRole('checkbox', { name: 'Yeni' })).toBeChecked()
  await expect(name).not.toBeChecked()
  await expect(dialog.getByRole('checkbox', { name: 'Özel' })).toHaveCount(0)
  await button(page, 'Uygula').click()
  await expect(page.locator('.dt-sort')).toHaveText(['Kod', 'Tutar', 'Yeni'])
  expect(await json(page, 'state')).toEqual({
    order: ['name', 'code', 'sum', 'new'],
    hidden: ['name'],
    pinned: [],
    widths: {},
  })
  await button(page, 'Sütunlar').click()
  await name.check()
  await page.keyboard.press('Escape')
  await expect(button(page, 'Sütunlar')).toBeFocused()
  await expect(page.locator('.dt-sort')).toHaveText(['Kod', 'Tutar', 'Yeni'])
})

for (const density of ['classic', 'wide']) {
  test(
    density +
      ': genişlik klavye, sürükleme ve iptalle değişir; sabit başlık ile hücre dar alanda hizalıdır',
    async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(url + '?columns&' + density)
      const handle = page.getByRole('separator', { name: 'Başlık · Sütun genişliği' })
      await expect(handle).toHaveAttribute('aria-valuenow', '200')
      await handle.press('Home')
      await expect(handle).toHaveAttribute('aria-valuenow', '104')
      await handle.press('ArrowRight')
      await handle.press('Shift+ArrowRight')
      await expect(handle).toHaveAttribute('aria-valuenow', '144')
      await expect(handle).toBeFocused()
      const box = (await handle.boundingBox())!
      await page.mouse.move(box.x + 5, box.y + 8)
      await page.mouse.down()
      await page.mouse.move(box.x + 35, box.y + 8)
      await expect(handle).toHaveAttribute('aria-valuenow', '174')
      await page.keyboard.press('Escape')
      await page.mouse.up()
      await expect(handle).toHaveAttribute('aria-valuenow', '144')
      await page.mouse.move(box.x + 5, box.y + 8)
      await page.mouse.down()
      await page.mouse.move(box.x + 55, box.y + 8)
      await page.mouse.up()
      await expect(handle).toHaveAttribute('aria-valuenow', '194')
      expect((await json(page, 'state')).widths).toEqual({ name: 194 })
      await expect(page.locator('th[aria-sort]')).toHaveCount(0)
      const pin = button(page, 'Başlık · Sütunu sabitle')
      await pin.press('Space')
      await expect(pin).toHaveAttribute('aria-pressed', 'true')
      await expect(pin).toBeFocused()
      await expect(page.locator('.dt-sort')).toHaveText(['Başlık', 'Kod', 'Tutar'])
      const region = page.getByRole('region', { name: 'Liste' })
      const geometry = await region.evaluate((wrap) => {
        wrap.scrollLeft = wrap.scrollWidth
        const head = wrap.querySelector('th')!
        const cell = wrap.querySelector('tbody td')!
        return {
          scroll: wrap.scrollLeft,
          first: head.getBoundingClientRect().left - wrap.getBoundingClientRect().left,
          cell: cell.getBoundingClientRect().left - wrap.getBoundingClientRect().left,
          width: head.getBoundingClientRect().width,
          padding: getComputedStyle(cell).paddingTop,
          pageWidth: document.documentElement.scrollWidth,
        }
      })
      expect(geometry.scroll).toBeGreaterThan(0)
      expect(geometry.first).toBeCloseTo(0)
      expect(geometry.cell).toBeCloseTo(0)
      expect(geometry.width).toBeCloseTo(194)
      expect(geometry.padding).toBe(density === 'wide' ? '12px' : '8px')
      expect(geometry.pageWidth).toBeLessThanOrEqual(360)
      await page.setViewportSize({ width: 320, height: 740 })
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '20px'
      })
      await handle.press('End')
      await expect(handle).toHaveAttribute('aria-valuenow', '320')
      await expect(page.locator('th[data-pinned]')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    },
  )
}

test('kanal izinleri ve kapsam: CSV filtreli, panoya yalnız seçim, baskıya güncel sayfa', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text
        },
      },
    })
  })
  await page.goto(url)
  await expect(button(page, 'Kopyala')).toBeDisabled()
  await page.getByLabel('Kaydı seç · A-1').check()
  await expect(page.locator('tfoot')).toContainText('Özel özet · A-1 · 1')
  await button(page, 'Kopyala').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', "Tutar\tBaşlık\n-12\t'=1 2  3")
  expect(await report(page)).toMatchObject({
    kind: 'copy',
    scope: 'selected',
    columnIds: ['sum', 'name'],
    rowKeys: ['A-1'],
  })
  await button(page, 'Sonraki sayfa').click()
  const download = page.waitForEvent('download')
  await button(page, 'CSV').click()
  const data = await readFile(await (await download).path(), 'utf8')
  expect(data.trim()).toBe('"Tutar";"Kod"\r\n"-12";"A-1"\r\n"34";"B-2"\r\n"40";"C-3"\r\n"62";"Toplam"')
  expect(await report(page)).toMatchObject({
    kind: 'csv',
    scope: 'filtered',
    columnIds: ['sum', 'code'],
    rowKeys: ['A-1', 'B-2', 'C-3'],
    includesTotals: true,
  })
  await print(page, true)
  await expect(page.locator('thead th')).toHaveText(['Kod'])
  await expect(page.locator('tbody td')).toHaveText(['C-3'])
  await expect(page.locator('body')).not.toContainText(/GİZLİ|Özel özet|Üst içerik|A-1|B-2|Gama/)
  await expect(page.locator('tfoot')).toHaveCount(0)
  expect(await report(page)).toMatchObject({
    kind: 'print',
    scope: 'page',
    columnIds: ['code'],
    rowKeys: ['C-3'],
  })
  await expect(page.locator('body')).toHaveAttribute('data-events', '3')
  await print(page, false)
  await expect(page.locator('tfoot')).toContainText('Özel özet · A-1 · 1')
  await expect(page.locator('tbody')).toContainText('Gama')
  await expect(page.locator('body')).not.toContainText('GİZLİ')
})

test('pano reddedildiğinde elle kopyalanan kapsam değişmez ve bildirim tekrarlanmaz', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new Error('Pano izni yok')
        },
      },
    })
  })
  await page.goto(url)
  await page.getByLabel('Kaydı seç · A-1').check()
  await button(page, 'Kopyala').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('textarea')).toHaveValue("Tutar\tBaşlık\n-12\t'=1 2  3")
  await expect(page.locator('body')).toHaveAttribute('data-events', '1')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(button(page, 'Kopyala')).toBeFocused()
  await expect(page.locator('body')).toHaveAttribute('data-events', '1')
})

test('baskı kapalıysa CSS ve beforeprint yolu kapalıdır', async ({ page }) => {
  await page.goto(url + '?block')
  await expect(page.getByRole('table')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('table')).toBeHidden()
  await print(page, true)
  await expect(page.locator('body')).not.toContainText(/A-1|B-2|GİZLİ|Üst içerik/)
  expect(await page.locator('body').getAttribute('data-events')).toBeNull()
  await print(page, false)
  await expect(page.locator('table')).toBeVisible()
})

test('görünür sütun kalmadığında eskiden saklanmış CSV eylemi bile veriye erişemez', async ({
  page,
}) => {
  await page.goto(url + '?guard')
  await page.getByLabel('Kaydı seç · A-1').check()
  await button(page, 'Eylemi sakla').click()
  await button(page, 'Görünürlüğü değiştir').click()
  await expect(page.getByText('Görünür sütun yok')).toBeVisible()
  await expect(page.getByTestId('selected')).toHaveText('')
  await button(page, 'Eski eylem').click()
  expect(await page.locator('body').getAttribute('data-events')).toBeNull()
  await expect(page.locator('body')).not.toContainText(/GİZLİ|A-1|B-2|Gama/)
  await button(page, 'Görünürlüğü değiştir').click()
  await expect(page.getByLabel('Kaydı seç · A-1')).not.toBeChecked()
})

for (const density of ['classic', 'wide']) {
  test(
    density + ': 20.000 eş yükseklikte kayıt, kaydırma ve arama sonrası sınırlı DOM',
    async ({ page }) => {
      await page.goto(url + '?virtual&' + density)
      const wrap = page.getByRole('region', { name: 'Büyük liste' })
      const records = page.locator('tbody tr[data-record]')
      await expect(records.first()).toHaveText('Satır 1')
      await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '20002')
      expect(await records.count()).toBeLessThanOrEqual(13)
      await page.evaluate(() => document.fonts.ready)
      await wrap.evaluate((el) => {
        el.scrollTop = el.scrollHeight
      })
      await expect(records.last()).toHaveText('Satır 20000')
      await expect(records.last()).toHaveAttribute('aria-rowindex', '20001')
      await expect(records.last()).toBeInViewport()
      expect(await records.count()).toBeLessThanOrEqual(13)
      await page.getByRole('searchbox').fill('Satır 199')
      await expect(records.first()).toHaveText('Satır 199')
      await expect(records.first()).toBeInViewport()
      await expect(page.locator('tfoot')).toContainText('111 kayıt')
    },
  )
}

test('sanal satır pencereden çıkınca bağlantı odağı kaybolmaz; ayrılınca ek satır kalkar', async ({
  page,
}) => {
  await page.goto(url + '?virtual&focus')
  const wrap = page.getByRole('region', { name: 'Büyük liste' })
  const link = page.getByRole('link', { name: 'Satır 1', exact: true })
  await link.focus()
  await wrap.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await expect(page.getByRole('link', { name: 'Satır 20000' })).toBeInViewport()
  await expect(link).toBeFocused()
  expect(await page.locator('tbody tr[data-record]').count()).toBeLessThanOrEqual(14)
  await wrap.focus()
  await expect(link).toHaveCount(0)
})

test('eski indisli görünümde sürükleme, sıralama, sayfa seçimi ve seçim temizleme', async ({ page }) => {
  await page.goto(url + '?legacy')
  await button(page, 'Sütunlar').click()
  const items = page.getByRole('dialog').getByRole('listitem')
  await items.filter({ hasText: 'Tutar' }).dragTo(items.first())
  await page.getByRole('checkbox', { name: 'Başlık' }).uncheck()
  await button(page, 'Uygula').click()
  await expect(page.locator('thead button')).toHaveText(['Tutar', 'Kod'])
  expect(await json(page, 'state')).toEqual({ order: [2, 0, 1, 3], hidden: [1, 3] })
  await button(page, 'Tutar').click()
  await button(page, 'Satır seç').click()
  await page.getByLabel('Sayfadakileri seç').check()
  await expect(page.locator('tfoot')).toContainText('Seçim toplamı · 2 kayıt')
  await button(page, 'Sonraki sayfa').click()
  await expect(page.locator('tfoot')).toContainText('Seçim toplamı · 2 kayıt')
  await button(page, 'Satır seç').click()
  await expect(page.locator('tfoot')).toContainText('Toplam · 3 kayıt')
})
