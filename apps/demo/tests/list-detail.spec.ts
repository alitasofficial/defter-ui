import { expect, test } from '@playwright/test'

test('ürün listesi seçimde de toplu düzenleme sunmaz, içe aktarım alanı metinle büyür', async ({
  page,
}) => {
  await page.goto('/inventory-items')
  const bulk = page.getByRole('button', { name: 'Toplu güncelle' })
  await expect(page.getByRole('link', { name: 'Yeni Envanter Ürünü' })).toBeVisible()
  await expect(bulk).toHaveCount(0)
  await page.getByRole('button', { name: 'Satır seç', exact: true }).click()
  await page.locator('main tbody').getByRole('checkbox').first().check()
  await expect(bulk).toHaveCount(0)
  await page.getByRole('button', { name: 'Satır seç', exact: true }).click()
  await page.getByRole('button', { name: 'İçe aktar' }).click()
  const dialog = page.getByRole('dialog')
  const lines = dialog.getByRole('textbox', { name: 'Satırlar' })
  const height = await lines.evaluate((area) => area.clientHeight)
  await lines.fill('A;Bir\nB;İki\nC;Üç\nD;Dört')
  await expect.poll(() => lines.evaluate((area) => area.clientHeight)).toBeGreaterThan(height)
  await dialog.getByRole('button', { name: 'İptal' }).click()
  await expect(dialog).toHaveCount(0)
})

test('kısmen tahsil edilen faturanın yalnız kalan tutarı, vade gününden sonra gecikir', async ({
  page,
}) => {
  await page.goto('/sales-invoices/view/sf037')
  const header = page.locator('main .page-title')
  await expect(header.locator('.primary')).toHaveText('Tahsil et')
  await expect(header.getByRole('link', { name: 'Düzenle' })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Sil', exact: true })).toHaveCount(0)
  const remaining = await page
    .locator('.stat')
    .filter({ hasText: 'Kalan' })
    .locator('strong')
    .innerText()
  const due = await page.locator('dt:text-is("Vade") + dd').innerText()
  const [day, month, year] = due.split('.').map(Number)
  await page.clock.setFixedTime(new Date(Date.UTC(year, month - 1, day, 12)))
  await page.locator('main a[href="/cariler/view/cr001"]').click()
  const overdue = page
    .locator('.stat')
    .filter({ hasText: 'Vadesi geçen fatura bakiyesi' })
    .locator('strong')
  await expect(overdue).toHaveText('0,00 ₺')
  await page.clock.setFixedTime(new Date(Date.UTC(year, month - 1, day + 1, 12)))
  await page.getByRole('button', { name: 'Cari Detayları' }).click()
  await expect(overdue).toHaveText(remaining)
  await expect(header.locator('.primary')).toHaveText('Tahsilat')
  await expect(header.getByRole('button', { name: 'Satış Faturası' })).toBeVisible()
  await header.getByRole('button', { name: 'Diğer işlemler' }).click()
  await expect(page.getByRole('link', { name: 'Düzenle' })).toHaveAttribute(
    'href',
    '/cariler/edit/cr001',
  )
  await expect(page.getByRole('button', { name: 'Çoğalt', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sil', exact: true })).toBeVisible()
})

test('mahsup ve virman filtreleri sekme değişiminde ve detaydan dönerken bağımsız kalır', async ({
  page,
}) => {
  await page.goto('/contact-moves')
  const offsets = page.getByRole('button', { name: 'Mahsuplar' })
  const transfers = page.getByRole('button', { name: 'Virmanlar' })
  const search = page.getByRole('searchbox', { name: 'Listede ara' })
  const party = page.getByRole('combobox', { name: 'Cari', exact: true })
  const rows = page.locator('main tbody a[data-main-link]')
  await offsets.click()
  await search.fill('MH-')
  await expect(rows).toHaveText([/^MH-/])
  await transfers.click()
  await expect(search).toHaveValue('')
  await expect(rows).toHaveCount(2)
  await page.getByRole('button', { name: 'Filtrele', exact: true }).click()
  await party.selectOption('cr008')
  await expect(rows).toHaveText([/^VR-/])
  await rows.first().click()
  await expect(page.locator('main h1')).toHaveText(/^VR-/)
  await page
    .getByRole('navigation', { name: 'Gezinme yolu' })
    .getByRole('link', { name: 'Mahsup ve Virman' })
    .click()
  await expect(transfers).toHaveAttribute('aria-pressed', 'true')
  await expect(party).toHaveValue('cr008')
  await expect(rows).toHaveText([/^VR-/])
  await offsets.click()
  await expect(search).toHaveValue('MH-')
  await expect(rows).toHaveText([/^MH-/])
  await transfers.click()
  await expect(search).toHaveValue('')
  await expect(party).toHaveValue('cr008')
})
