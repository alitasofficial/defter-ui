import { expect, test, type Page } from '@playwright/test'

async function open(page: Page, path: string) {
  await page.goto(path)
  // Server-rendered controls are visible before React attaches their handlers.
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
}

test('cari araması tahsilatın bağlı olduğu faturayı yalnızca gerçek seçimde değiştirir', async ({
  page,
}) => {
  await open(page, '/sales-invoices')
  const unpaid = page.locator('main tbody tr').filter({
    has: page.locator('.badge', { hasText: /Açık|Kısmi|Vadesi geçti/ }),
  })
  await unpaid.first().getByRole('link').first().click()
  await page.getByRole('button', { name: 'Tahsil et', exact: true }).click()
  const combo = page.getByRole('combobox', { name: /Cari \(Müşteri\)/ })
  const party = page.locator('input[name="party"]')
  const invoice = page.locator('select[name="invoice"]')
  await expect(invoice).toHaveValue(/.+/)
  const original = await combo.inputValue()
  const partyId = await party.inputValue()
  const invoiceId = await invoice.inputValue()
  await combo.focus()
  await combo.press('Enter')
  await expect(invoice).toHaveValue(invoiceId)
  await combo.fill('Mavi Liman')
  await expect(party).toHaveValue(partyId)
  await combo.press('Escape')
  await expect(combo).toHaveValue(original)
  await combo.fill('Mavi Liman')
  await combo.blur()
  await expect(combo).toHaveValue(original)
  await expect(invoice).toHaveValue(invoiceId)
  await combo.fill('Mavi Liman')
  await combo.press('Enter')
  await expect(combo).toHaveValue(/Mavi Liman/)
  await expect(party).not.toHaveValue(partyId)
  await expect(invoice).toHaveValue('')
  await page.getByRole('button', { name: 'Seçimi temizle' }).click()
  await expect(party).toHaveValue('')
  await expect(invoice).toBeDisabled()
})

test('bileşik alanın ipucu ve geçersiz girişin hatası kontrole bağlıdır', async ({ page }) => {
  await open(page, '/components/Field')
  await expect(page.getByRole('textbox', { name: 'Referans' })).toHaveAccessibleDescription(
    'Belge numarasını elle değiştirebilirsiniz.',
  )
  await open(page, '/components/Input')
  const input = page.getByRole('textbox', { name: 'E-posta' })
  await input.fill('x')
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await expect(input).toHaveAccessibleDescription('Geçerli bir e-posta adresi girin.')
  await input.fill('x@example.com')
  await expect(input).not.toHaveAttribute('aria-invalid', 'true')
  await expect(input).toHaveAccessibleDescription('')
})

test('menüde devre dışı bağlantı gezinemez ve klavye odağı almaz', async ({ page }) => {
  await open(page, '/components/Dropdown')
  const trigger = page.getByRole('button', { name: 'Tüm faturalar', exact: true })
  await trigger.press('ArrowDown')
  const panel = page.locator('[data-defter-ui="portal"] .popover')
  await expect(panel.getByRole('button', { name: 'Tüm faturalar' })).toBeFocused()
  await expect(panel.getByRole('button', { name: 'Arşiv' })).toBeDisabled()
  await expect(panel.locator('a[href="/archive"]')).toHaveCount(0)
  await page.keyboard.press('End')
  await expect(panel.getByRole('button', { name: 'Kapalı faturalar' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('sayfalar arası seçim kopyalama ve baskıda aynı kayıtları verir', async ({ page }) => {
  await open(page, '/sales-invoices')
  const table = page.locator('main .data-table')
  await expect(table.getByRole('checkbox')).toHaveCount(0)
  await page.getByRole('button', { name: 'Satır seç', exact: true }).click()
  const rows = table.locator('tbody tr')
  const first = rows.first()
  const reference = first.locator('a[data-main-link]')
  await first.locator('.select-cell').click({ position: { x: 1, y: 2 } })
  await expect(page).toHaveURL('/sales-invoices')
  await expect(first.getByRole('checkbox')).toBeChecked()
  const one = await reference.innerText()
  await expect(table.locator('tfoot .money').first()).toHaveText(
    await first.locator('.right.money').first().innerText(),
  )
  await page.getByRole('button', { name: 'Sonraki sayfa' }).click()
  await expect(reference).not.toHaveText(one)
  const two = await reference.innerText()
  await first.getByRole('checkbox').check()
  await expect(page.locator('main')).toContainText('2 seçili')
  await expect(table.locator('tfoot')).toContainText('Seçim toplamı · 2 kayıt')
  await page.evaluate(() => {
    let copied = ''
    navigator.clipboard.writeText = async (text) => {
      copied = text
    }
    navigator.clipboard.readText = async () => copied
  })
  await page.getByRole('button', { name: 'Kopyala', exact: true }).click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied.split('\n')).toEqual([
    expect.any(String),
    expect.stringContaining(one),
    expect.stringContaining(two),
  ])
  const pageLength = await rows.count()
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await expect(rows.locator('a[data-main-link]')).toHaveText([one, two])
  await expect(table.locator('tfoot')).toContainText('Seçim toplamı · 2 kayıt')
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect(rows).toHaveCount(pageLength)
  await expect(first.getByRole('checkbox')).toBeChecked()
})

test('engellenen veya iptal edilen silmede seçim korunur, başarılı silmede temizlenir', async ({
  page,
}) => {
  await open(page, '/cariler')
  await expect(page.locator('main .data-table').getByRole('checkbox')).toHaveCount(0)
  await page.getByRole('button', { name: 'Satır seç', exact: true }).click()
  const remove = page.getByRole('button', { name: 'Seçileni sil' })
  const linked = page.getByRole('row').filter({ hasText: 'CR-001' }).getByRole('checkbox')
  await linked.check()
  await remove.click()
  const portal = page.locator('[data-defter-ui="portal"]')
  await expect(portal.getByRole('status')).toContainText('Bu kayda bağlı işlemler var.')
  await expect(linked).toBeChecked()
  await linked.uncheck()
  const available = page.getByRole('row').filter({ hasText: 'CR-FX-USD' }).getByRole('checkbox')
  await available.check()
  await remove.click()
  const dialog = portal.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Vazgeç' }).click()
  await expect(available).toBeChecked()
  await remove.click()
  await dialog.getByRole('button', { name: 'Sil', exact: true }).click()
  await expect(available).toHaveCount(0)
  await expect(remove).toHaveCount(0)
})

test('tablo sütunları dışarıdan ve sütun penceresinden aynı durumla yönetilir', async ({ page }) => {
  await open(page, '/components/DataTable?ornek=DataTableColumns')
  const sample = page.locator('[data-demo="DataTable"]')
  const code = sample.getByRole('columnheader', { name: 'Kod' })
  const count = sample.getByRole('columnheader', { name: 'Stok' })
  await expect(code).toBeVisible()
  await sample.getByRole('button', { name: 'Kodu gizle' }).click()
  await expect(code).toHaveCount(0)
  await sample.getByRole('button', { name: 'Sütunlar', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('checkbox', { name: 'Kod' })).not.toBeChecked()
  await dialog.getByRole('button', { name: 'Stok yukarı' }).click()
  await dialog.getByRole('checkbox', { name: 'Stok' }).uncheck()
  await dialog.getByRole('button', { name: 'Uygula' }).click()
  await expect(count).toHaveCount(0)
  await sample.getByRole('button', { name: 'Tüm sütunları göster' }).click()
  await expect(code).toBeVisible()
  await expect(count).toBeVisible()
  await expect(sample.getByRole('columnheader')).toHaveText(['Kod', 'Stok', 'Ürün'])
})
