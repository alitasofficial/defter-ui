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
  url = server.resolvedUrls!.local[0] + 'roadmap.html'
})

test.afterAll(async () => {
  await server?.close()
})

test.beforeEach(async ({ page }) => {
  await page.goto(url)
  await expect(page.getByLabel('Hesaplar')).toBeVisible()
})
test('yerel stil, özel simge ve ardışık tekil bildirim; kritik hata otomatik kapanmaz', async ({
  page,
}) => {
  await expect(page.locator('.document-label')).toHaveCount(1)
  await expect(page.locator('.document-label')).toHaveText('Yerel etiket')
  const notices = page.locator('[data-defter-ui="portal"] .toast')
  await page.getByRole('button', { name: 'Üç bildirim' }).click()
  await expect(notices).toHaveCount(1)
  await expect(notices).toHaveText('Bir')
  const close = page.getByRole('button', { name: 'Bildirimi kapat' })
  await close.click()
  await expect(notices).toHaveAttribute('role', 'alert')
  await page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
  await expect(notices).toHaveText('İki')
  await close.click()
  await expect(notices).toHaveText('Üç')
  await close.click()
  await expect(notices).toHaveCount(0)
})
test('açılır panel içinden açılan tarih penceresi üst katmanı ve taslağı korur', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Filtre yaz' })
  await trigger.click()
  const note = page.getByLabel('Geçici açıklama')
  await note.fill('Kalan işler')
  const picker = page.getByRole('button', { name: /^Tarih/ })
  await picker.click()
  await page.getByText('Özel aralık…', { exact: true }).click()
  const modal = page.getByRole('dialog', { name: /Tarih · Özel aralık/ })
  await expect(modal).toBeVisible()
  await modal.getByLabel('Başlangıç').fill('2026-02-03')
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await expect(note).toHaveValue('Kalan işler')
  await picker.click()
  await page.getByText('Özel aralık…', { exact: true }).click()
  await modal.getByLabel('Başlangıç').fill('2026-02-03')
  await modal.getByRole('button', { name: 'Uygula' }).click()
  await expect(note).toHaveValue('Kalan işler')
  await expect(picker).toContainText('03.02.2026')
  await note.press('Escape')
  await expect(trigger).toBeFocused()
})
test('basit tabloda hücre durumu dizin değil satır kimliğine aittir', async ({ page }) => {
  const cell = page.getByLabel('Bursa')
  await cell.fill('Açık')
  await page.getByText('Sırayı ters çevir').click()
  await expect(page.getByRole('table', { name: 'İller' }).locator('tbody tr').first()).toContainText(
    'Bolu',
  )
  await expect(cell).toHaveValue('Açık')
  await expect(page.getByLabel('Bolu')).toHaveValue('')
})
test('10.000 seçenek: kapalı DOM boş, pencere ve uçtan uca seçim çalışır', async ({ page }) => {
  const field = page.getByRole('combobox', { name: 'Hesaplar' })
  const all = page.locator('[role=option]')
  await expect(all).toHaveCount(0)
  await field.focus()
  await expect(page.getByRole('option', { name: 'Hesap 0', exact: true })).toBeVisible()
  expect(await all.count()).toBeLessThan(45)
  await field.press('End')
  const last = page.getByRole('option', { name: 'Hesap 9999' })
  await expect(last).toBeInViewport()
  await expect(field).toHaveAttribute('aria-activedescendant', (await last.getAttribute('id')) as string)
  await field.press('Enter')
  await expect(field).toHaveValue('Hesap 9999')
  await expect(all).toHaveCount(0)
  await field.click()
  await expect(last).toBeInViewport()
  await field.fill('eşleşmeyen')
  await expect(page.getByText('Sonuç bulunamadı')).toBeVisible()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await field.press('Escape')
  await expect(field).toHaveValue('Hesap 9999')
  const custom = page.getByLabel('Serbest')
  await custom.fill('Yeni etiket')
  await custom.press('Enter')
  await expect(page.getByText('Gönderim: 1')).toBeVisible()
  await expect(custom).toHaveValue('Yeni etiket')
})
test('mali dönem, artık yıl, iki zorunlu sınır ve bağımsız form anahtarları', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Dönemler' })
  const input = page.getByLabel('Dönem seçimi')
  await expect(input.locator('option[value="old"]')).toBeDisabled()
  const valid = () => form.evaluate((el) => (el as HTMLFormElement).checkValidity())
  expect(await valid()).toBe(false)
  await input.selectOption('2024-02')
  await expect(page.getByLabel('Bitiş')).toHaveValue('2024-02-29')
  await input.selectOption('2024-Q4')
  await expect(page.getByLabel('Başlangıç')).toHaveValue('2024-10-01')
  await expect(page.getByLabel('Bitiş')).toHaveValue('2024-12-31')
  await input.selectOption('fiscal')
  expect(await form.evaluate((el) => Object.fromEntries(new FormData(el as HTMLFormElement)))).toEqual({
    period: 'fiscal',
    bas: '2024-04-01',
    son: '2025-03-31',
  })
  expect(await valid()).toBe(true)
  await page.getByLabel('Başlangıç').fill('')
  expect(await valid()).toBe(false)
})
test('yan yana kapsamlar, iç sağlayıcı, form ve katmanlar birbirinden bağımsız', async ({ page }) => {
  const tokens = (node: Element) =>
    ['--row-padding', '--color-text', '--radius-sm'].map((name) =>
      getComputedStyle(node).getPropertyValue(name).trim(),
    )
  const first = page.locator('main > div').first()
  expect(await first.evaluate(tokens)).toEqual(['8px', '#131f22', '4px'])
  const inside = page.getByLabel('İç alan')
  expect(await inside.evaluate(tokens)).toEqual(['8px', '#124025', '7px'])
  await expect(inside).toHaveAttribute('data-size', 'small')
  const mode = page.getByText('Yoğunluk wide')
  await expect(mode).toHaveClass(/small/)
  const open = page.getByRole('button', { name: 'Aç', exact: true })
  await open.focus()
  await open.press('Enter')
  const modal = page.getByRole('dialog', { name: 'Hesap' })
  expect(await modal.evaluate(tokens)).toEqual(['12px', '#124025', '7px'])
  await expect(modal.getByLabel('Not')).toHaveAttribute('data-size', 'large')
  await expect(modal.getByRole('button', { name: 'Close' })).toBeVisible()
  const inner = modal.getByText('Kontrol')
  await inner.focus()
  await inner.press('Enter')
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(inner).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  for (const [label, title] of [
    ['Form aç', 'Oluştur'],
    ['Çekmece aç', 'Ayrıntılar'],
  ]) {
    const button = page.getByRole('button', { name: label })
    await button.focus()
    await button.press('Enter')
    const dialog = page.getByRole('dialog', { name: title })
    expect(await dialog.evaluate(tokens)).toEqual(['12px', '#124025', '7px'])
    if (label === 'Form aç') await expect(dialog.getByText('Record')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(button).toBeFocused()
  }
  await mode.click()
  await expect(page.getByText('Yoğunluk classic')).toBeVisible()
  await expect(page.locator('body')).not.toHaveClass(/classic|wide/)
  expect(await first.evaluate(tokens)).toEqual(['8px', '#131f22', '4px'])
  await page.getByText('Menü').click()
  expect(await page.getByText('Seçenek').evaluate(tokens)).toEqual(['8px', '#124025', '7px'])
})
test('dar ekran: ipucu ve açılır içerik Escape ile sırayla kapanır', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  const open = page.getByRole('button', { name: 'Bilgi', exact: true })
  await open.focus()
  await open.press('Enter')
  const panel = page.getByRole('dialog', { name: 'Bilgi kutusu' })
  const tool = page.getByRole('tooltip')
  await expect(tool).toBeVisible()
  await expect(page.getByRole('button', { name: 'İpucu' })).toHaveAccessibleDescription(
    'Alan bilgisi Bu alan düzenlenebilir',
  )
  for (const item of [tool, panel]) {
    const box = await item.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(320)
  }
  await page.keyboard.press('Escape')
  await expect(tool).toHaveCount(0)
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(open).toBeFocused()
  await open.click()
  await page.getByRole('button', { name: 'Bitti' }).click()
  await expect(panel).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
test('panel sekmeleri ilişkili, devre dışı öğeler atlanır', async ({ page }) => {
  const tab = page.getByRole('tab', { name: 'Bir' })
  await tab.focus()
  await tab.press('ArrowRight')
  const last = page.getByRole('tab', { name: 'Üç' })
  await expect(last).toBeFocused()
  const content = page.getByRole('tabpanel')
  await expect(content).toHaveAccessibleName('Üç')
  await expect(content).toHaveText('C içeriği')
  await expect(last).toHaveAttribute('aria-controls', (await content.getAttribute('id')) as string)
})
