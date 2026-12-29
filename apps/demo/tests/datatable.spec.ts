import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('sayfa boyutu son sayfanın sınırlarını belirler', async ({ page }) => {
  await page.goto('/components/Pagination')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const nav = page.getByRole('navigation', { name: 'Sayfalama' })
  const size = nav.getByRole('combobox')
  const next = nav.getByRole('button', { name: 'Sonraki sayfa' })
  await size.selectOption('50')
  await next.click()
  await expect(nav).toContainText('51–100 / 128')
  await size.selectOption('100')
  await expect(nav).toContainText('1–100 / 128')
  await next.click()
  await expect(nav).toContainText('101–128 / 128')
  await expect(next).toBeDisabled()
  await size.selectOption('all')
  await expect(nav).toContainText('1–128 / 128')
  await expect(next).toBeDisabled()
})

test('sayfa boyutu ilk sayfaya döner; Tümü arama ve filtrelemeye uyar', async ({ page }) => {
  await page.goto('/sales-invoices')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const panel = page.locator('main .list-panel')
  const rows = panel.locator('tbody tr')
  const size = panel.getByRole('combobox', { name: 'Sayfa başına kayıt' })
  const next = panel.getByRole('button', { name: 'Sonraki sayfa' })
  const range = panel.locator('.pagination [aria-live]')
  await expect(rows).toHaveCount(25)
  await next.click()
  await expect(range).toHaveText('26–48 / 48')
  for (const option of ['50', '100', 'all']) {
    await size.selectOption(option)
    await expect(rows).toHaveCount(48)
    await expect(range).toHaveText('1–48 / 48')
    await expect(next).toBeDisabled()
  }
  const search = panel.getByRole('searchbox')
  await search.fill('TASPINAR')
  await expect(range).toHaveText('1–4 / 4')
  await search.fill('eşleşmeyen-kayıt')
  await expect(range).toHaveText('0–0 / 0')
  await panel.getByRole('button', { name: 'Filtreleri temizle' }).click()
  await expect(size).toHaveValue('all')
  await expect(rows).toHaveCount(48)
  await size.selectOption('25')
  await expect(range).toHaveText('1–25 / 48')
  await expect(next).toBeEnabled()
})

test('sürüklenen sütunun toplamı taşınır, sıra sıfırlanınca gizli sütunlar korunur', async ({
  page,
}) => {
  await page.goto('/components/DataTable')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const panel = page.locator('main .list-panel')
  const columns = panel.getByRole('button', { name: 'Sütunlar' })
  const headers = panel.getByRole('columnheader')
  const dialog = page.getByRole('dialog')
  const items = dialog.getByRole('listitem')
  const apply = dialog.getByRole('button', { name: 'Uygula' })
  const total = await panel.locator('tfoot .money').first().innerText()
  await columns.click()
  await items.filter({ hasText: 'Tutar' }).dragTo(items.first())
  await dialog.getByRole('checkbox', { name: 'Cari' }).uncheck()
  await apply.click()
  const order = ['Tutar', 'Referans', 'Tarih', 'Durum']
  await expect(headers).toHaveText(order)
  await expect(panel.locator('tfoot td').first()).toHaveText(total)
  await expect(panel.locator('tfoot')).toContainText('Toplam · 6 kayıt')
  const download = page.waitForEvent('download')
  await panel.getByRole('button', { name: 'CSV', exact: true }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('Örnek faturalar.csv')
  const csv = await readFile(await file.path(), 'utf8')
  expect(csv.split('\r\n')[0].trim()).toBe('"' + order.join('";"') + '"')
  await columns.click()
  await dialog.getByRole('button', { name: 'Sırayı sıfırla' }).click()
  await apply.click()
  await expect(headers).toHaveText(['Referans', 'Tarih', 'Tutar', 'Durum'])
})

test('sütun sırası ve görünürlüğü birlikte uygulanır ve kayıtlı görünüme yansır', async ({ page }) => {
  await page.goto('/sales-invoices')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const panel = page.locator('main .list-panel')
  const headers = panel.locator('thead button')
  const columns = panel.getByRole('button', { name: 'Sütunlar' })
  const dialog = page.getByRole('dialog', { name: 'Sütunları düzenle' })
  const up = dialog.getByRole('button', { name: 'Referans yukarı' })
  const due = dialog.getByRole('checkbox', { name: 'Vade' })
  await panel.getByRole('button', { name: 'Referans', exact: true }).click()
  const firstRef = await panel.locator('tbody tr:first-child td:nth-child(2)').innerText()

  await columns.click()
  await up.press('Enter')
  await expect(up).toBeDisabled()
  await expect(dialog.getByRole('checkbox', { name: 'Referans' })).toBeFocused()
  await due.uncheck()
  await dialog.getByRole('button', { name: 'Vazgeç' }).click()
  await expect(headers.first()).toHaveText('Tarih')
  await columns.click()
  await expect(due).toBeChecked()
  await up.click()
  await due.uncheck()
  await dialog.getByRole('button', { name: 'Uygula' }).click()

  const order = ['Referans', 'Tarih', 'Cari', 'Tutar', 'Kalan', 'Durum']
  await expect(headers).toHaveText(order)
  await expect(panel.locator('thead th:first-child')).toHaveAttribute('aria-sort', 'ascending')
  await expect(panel.locator('tbody tr:first-child td:first-child')).toHaveText(firstRef)
  await page.reload()
  await expect(headers).toHaveText(order)
})

test('tarih kısayolları ve özel aralık duruma göre süzülen satırlarla birlikte çalışır', async ({
  page,
}) => {
  await page.goto('/components/DataTable')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const panel = page.locator('main .list-panel')
  const rows = panel.locator('tbody tr')
  const date = panel.getByRole('button', { name: /^Fatura tarihi/ })
  const menu = page.locator('.popover')
  const choice = (name: string) => menu.getByRole('button', { name, exact: true })
  const dates = (await rows.locator('td:nth-child(2)').allTextContents()).map((d) =>
    d.split('.').reverse().join('-'),
  )
  await date.click()
  await expect(menu.getByRole('button')).toHaveText([
    'Tüm zamanlar',
    'Bugün',
    'Son 7 gün',
    'Son 30 gün',
    'Bu hafta',
    'Bu ay',
    'Özel aralık…',
  ])
  await expect(choice('Tüm zamanlar')).toHaveAttribute('aria-pressed', 'true')
  for (const [name, count] of [
    ['Bugün', 1],
    ['Son 7 gün', 3],
    ['Son 30 gün', 5],
  ] as const) {
    await choice(name).click()
    await expect(rows).toHaveCount(count)
    await expect(panel.locator('tfoot')).toContainText(count + ' kayıt')
    await date.click()
    await expect(choice(name)).toHaveAttribute('aria-pressed', 'true')
  }
  await choice('Özel aralık…').click()
  const dialog = page.getByRole('dialog')
  const start = dialog.getByLabel('Başlangıç')
  const end = dialog.getByLabel('Bitiş')
  await expect(start).toHaveValue(dates[4])
  await expect(end).toHaveValue(dates[0])
  await start.fill(dates[1])
  await end.fill(dates[2])
  await expect(dialog.getByRole('alert')).toContainText('Bitiş başlangıçtan önce olamaz')
  await dialog.getByRole('button', { name: 'Vazgeç' }).click()
  await expect(date).toHaveAccessibleName('Fatura tarihi: Son 30 gün')
  await date.click()
  await choice('Özel aralık…').click()
  await start.fill(dates[3])
  await end.fill(dates[1])
  await dialog.getByRole('button', { name: 'Uygula' }).click()
  await expect(rows.locator('td:first-child')).toHaveText(['SF-147', 'SF-146', 'SF-145'])
  await panel.getByRole('button', { name: 'Filtrele', exact: true }).click()
  await panel.getByLabel('Durum').selectOption('Kapandı')
  await expect(rows.locator('td:first-child')).toHaveText(['SF-147', 'SF-145'])
  await date.press('ArrowDown')
  await expect(choice('Özel aralık…')).toHaveAttribute('aria-pressed', 'true')
  await choice('Tüm zamanlar').click()
  await expect(rows).toHaveCount(3)
  await expect(panel.getByLabel('Durum')).toHaveValue('Kapandı')
})

test.describe('İş gününe göre tarih kısayolları', () => {
  test.use({ timezoneId: 'UTC' })

  test('Bugün İstanbul gününü izler ve detaydan dönüşte eski sınırlar yenilenir', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-28T22:30:00Z'))
    await page.goto('/sales-invoices')
    const menu = page.getByRole('button', { name: /^Fatura tarihi/ })
    const first = page.locator('main tbody tr').first()
    await menu.click()
    await page.getByRole('button', { name: 'Bugün', exact: true }).click()
    await expect(first.locator('td').first()).toHaveText('29.12.2026')
    await first.getByRole('link').click()
    await expect(page).toHaveURL(/sales-invoices\/view\//)
    await page.clock.setFixedTime(new Date('2026-12-29T22:30:00Z'))
    await page.goBack()
    await expect(menu).toHaveAccessibleName('Fatura tarihi: Bugün')
    await expect(page.getByText('Eşleşen kayıt yok')).toBeVisible()
    await menu.click()
    await page.getByRole('button', { name: 'Özel aralık…' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Başlangıç')).toHaveValue('2026-12-30')
    await expect(dialog.getByLabel('Bitiş')).toHaveValue('2026-12-30')
  })

  test('açık listede gece yarısı hazır dönem değişir, özel aralık sabit kalır', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-28T20:59:00Z') })
    await page.goto('/sales-invoices')
    const menu = page.getByRole('button', { name: /^Fatura tarihi/ })
    const first = page.locator('main tbody tr').first()
    await menu.click()
    await page.getByRole('button', { name: 'Bugün', exact: true }).click()
    await expect(first.locator('td').first()).toHaveText('28.12.2026')
    await page.clock.fastForward(61_000)
    await expect(page.getByText('Eşleşen kayıt yok')).toBeVisible()
    await menu.click()
    await page.getByRole('button', { name: 'Özel aralık…' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Başlangıç').fill('2026-12-28')
    await dialog.getByLabel('Bitiş').fill('2026-12-28')
    await dialog.getByRole('button', { name: 'Uygula' }).click()
    await page.clock.fastForward('24:00:00')
    await expect(menu).toHaveAccessibleName('Fatura tarihi: 28.12.2026')
    await expect(first.locator('td').first()).toHaveText('28.12.2026')
  })
})

test('seçimi kapatınca satır seçimleri ve seçim toplamı temizlenir', async ({ page }) => {
  await page.goto('/cariler')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const panel = page.locator('main .list-panel')
  const toggle = panel.getByRole('button', { name: 'Satır seç' })
  await expect(panel.locator('.date-caption')).toHaveCount(0)
  await toggle.click()
  await panel
    .getByRole('checkbox', { name: /Kaydı seç/ })
    .first()
    .check()
  await expect(panel.locator('tfoot')).toContainText('Seçim toplamı · 1 kayıt')
  await toggle.click()
  await expect(panel.getByRole('checkbox')).toHaveCount(0)
  await expect(panel.locator('tfoot')).toContainText('Toplam · 19 kayıt')
  await toggle.click()
  await expect(panel.getByRole('checkbox', { checked: true })).toHaveCount(0)
})
