import { expect, test } from '@playwright/test'

test('faturadan tahsilat hesap seçimi ister ve kısmi tutarı yeniden bağlarken korur', async ({
  page,
}) => {
  await page.goto('/sales-invoices/view/sf048')
  await expect(page.locator('body')).toHaveClass(/classic|wide/)
  await page.getByRole('button', { name: 'Tahsil et', exact: true }).click()
  const account = page.getByRole('combobox', { name: 'Tahsilat hesabı' })
  const amount = page.getByLabel('Tutar (TRY)')
  const invoice = page.locator('select[name="invoice"]')
  const summary = page.locator('form .info-grid')
  const create = page.getByRole('button', { name: 'Oluştur', exact: true })
  await expect(account).toHaveValue('')
  await expect(summary.locator('dd')).toHaveText(['Seçilmedi', '40.058,40 ₺', '40.058,40 ₺', '0,00 ₺'])
  await create.click()
  await expect(account).toHaveAttribute('aria-invalid', 'true')
  await account.selectOption('bk001')
  await amount.fill('1.234,50')
  await invoice.selectOption('')
  await invoice.selectOption('sf048')
  await expect(amount).toHaveValue('1.234,50')
  await expect(summary.locator('dd')).toHaveText([
    'Ufuk Bankası · Ticari',
    '40.058,40 ₺',
    '1.234,50 ₺',
    '38.823,90 ₺',
  ])
  await amount.fill('40.058,41')
  await expect(amount).toHaveAccessibleDescription('Açık tutar 0,01 ₺ aşıldı.')
  await create.click()
  await expect(page).toHaveURL('/receipts/new')
  await amount.fill('1.234,50')
  await create.click()
  await expect(page.locator('main h1')).toHaveText(/^TH-/)
  await page.goto('/sales-invoices/view/sf048')
  await expect(page.locator('main .cards strong').last()).toHaveText('38.823,90 ₺')
})

test('yevmiye satırında aynı anda borç ve alacak girilemez', async ({ page }) => {
  await page.goto('/journal-entries/new')
  await expect(page.locator('body')).toHaveClass(/classic|wide/)
  await page.getByLabel('1. satır Hesap').selectOption({ label: 'Kasa' })
  await page.getByLabel('1. satır Borç').fill('10')
  const credit = page.getByLabel('1. satır Alacak')
  await credit.fill('10')
  await expect(credit).toHaveAttribute('aria-invalid', 'true')
  await credit.clear()
  await expect(credit).not.toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Dengele' }).click()
  await expect(page.getByLabel('2. satır Alacak')).toHaveValue('10')
  await expect(page.locator('.editor-totals')).toContainText('Dengede')
})

test('para birimi değişip geri gelince elle girilen kur ve tutar kaybolmaz', async ({ page }) => {
  await page.goto('/receipts/new')
  const currency = page.getByRole('combobox', { name: 'Para birimi' })
  const rate = page.getByRole('textbox', { name: 'Kur', exact: true })
  await currency.selectOption('USD')
  await rate.fill('41,523456')
  await page.getByLabel('Tutar (USD)').fill('100,25')
  await currency.selectOption('EUR')
  await expect(rate).not.toHaveValue('41,523456')
  await currency.selectOption('USD')
  await expect(rate).toHaveValue('41,523456')
  await expect(page.getByLabel('Tutar (USD)')).toHaveValue('100,25')
  await expect(page.locator('form .info-grid')).toContainText('4.162,73 ₺')
})
