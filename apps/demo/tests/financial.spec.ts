import { expect, test, type Page } from '@playwright/test'

async function openExample(page: Page, name: string) {
  await page.goto('/components/' + name)
  // Catalog examples are server rendered. The display hook runs after React attaches the controls.
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
}

test('finans alanlarında ham giriş korunur, hatalı küsurat ve geçersiz tarih açıklanır', async ({
  page,
}) => {
  await openExample(page, 'MoneyInput')
  const amount = page.getByRole('textbox', { name: 'Tahsilat' })
  await amount.fill('1.234,')
  await expect(amount).toHaveValue('1.234,')
  await expect(page.locator('main output')).toBeEmpty()
  await amount.fill('1,234')
  await amount.press('Tab')
  await expect(amount).toHaveAttribute('aria-invalid', 'true')
  await amount.fill('1.234,50')
  await expect(page.locator('main output')).toHaveText('1.234,50 ₺')
  await openExample(page, 'DateInput')
  const date = page.getByRole('textbox', { name: 'Vade tarihi' })
  await date.fill('290223')
  await date.press('Tab')
  await expect(date).toHaveAttribute('aria-invalid', 'true')
  await date.fill('290224')
  await date.press('Tab')
  await expect(date).toHaveValue('29.02.2024')
  await expect(page.locator('main output')).toContainText('2024-02-29')
})

test('fatura ve yevmiye girişlerinde nokta binlik, virgül ondalık ayırıcıdır', async ({ page }) => {
  await page.goto('/sales-invoices/new')
  await page.getByLabel('1. satır Miktar', { exact: true }).fill('1.234')
  await page.getByLabel('1. satır Birim fiyat').fill('1,234')
  await page.getByLabel('1. satır KDV %').fill('0')
  const total = page.getByLabel('1. satır Satır toplamı')
  await expect(total).toHaveValue('1.522,76')
  await expect(total).toHaveAccessibleDescription('TRY')
  await expect(total).not.toBeEditable()
  await page.goto('/journal-entries/new')
  const debit = page.getByLabel('1. satır Borç')
  await debit.fill('1.234')
  await expect(page.locator('.editor-totals')).toContainText('1.234,00 ₺')
  await debit.fill('1,234')
  await debit.press('Tab')
  await expect(debit).toHaveAttribute('aria-invalid', 'true')
  await expect(debit).toHaveValue('1,234')
})

test('yevmiye hatalı tutarı sıfır saymaz, Dengele yalnız boş satırı doldurur', async ({ page }) => {
  await page.goto('/journal-entries/new')
  const balance = page.getByRole('button', { name: 'Dengele' })
  const credit = page.getByLabel('2. satır Alacak')
  await page.getByLabel('1. satır Borç').fill('100')
  await credit.fill('25,')
  await credit.press('Tab')
  await expect(balance).toBeDisabled()
  await expect(credit).toHaveValue('25,')
  await expect(page.locator('.editor-subtotal')).toContainText('100,00 ₺ / —')
  await expect(page.locator('.editor-totals')).toContainText('Alacak —')
  await expect(page.locator('.editor-totals')).not.toContainText('Dengede')
  await credit.fill('25,50')
  await balance.click()
  await expect(credit).toHaveValue('25,50')
  await expect(page.getByLabel('3. satır Alacak')).toHaveValue('74,5')
  await expect(page.locator('.editor-totals')).toContainText('Dengede')
})

test('fatura eksik satırı toplamdan düşmez, düzeltince tutarları yeniden gösterir', async ({ page }) => {
  await page.goto('/sales-invoices/new')
  await page.getByLabel('1. satır Birim fiyat').fill('100')
  await page.getByRole('button', { name: 'Satır ekle' }).click()
  const price = page.getByLabel('2. satır Birim fiyat')
  const total = page.getByLabel('2. satır Satır toplamı')
  const summary = page.locator('.editor-totals')
  await price.fill('50,')
  await expect(page.getByLabel('1. satır Satır toplamı')).toHaveValue('120,00')
  await expect(total).toHaveValue('')
  await expect(total).toHaveAttribute('placeholder', '—')
  await expect(summary.locator('b')).toHaveText(['—', '—', '—'])
  await price.fill('50')
  await expect(summary).toContainText('180,00 ₺')
  await page.getByLabel('2. satır KDV %').fill('12,34567')
  await expect(total).toHaveValue('')
  await expect(summary).toContainText('Genel toplam —')
  await page.getByLabel('2. satır KDV %').fill('10')
  await expect(total).toHaveValue('55,00')
  await expect(summary).toContainText('175,00 ₺')
})

test('dört ondalıklı KDV tanımdan, ürün içe aktarımından ve düzenlemeden faturaya taşınır', async ({
  page,
}) => {
  await page.goto('/settings/tax-code-form')
  await page.locator('input[name="name"]').fill('Hassas KDV')
  await page.locator('input[name="rate"]').fill('12,3456')
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Hassas KDV' })).toContainText('%12,3456')

  await page.goto('/inventory-items')
  await page.getByRole('button', { name: 'İçe aktar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Satırlar').fill('KDV-4;Hassas ürün;Adet;10000;3000;12,3456')
  await dialog.getByRole('button', { name: 'İçe aktar' }).click()
  await page.getByRole('link', { name: 'Hassas ürün' }).click()
  await page.getByRole('link', { name: 'Düzenle' }).click()
  await expect(page.getByLabel('KDV (%)')).toHaveValue('12,3456')
  await page.getByRole('button', { name: 'Güncelle' }).click()
  await page.getByRole('button', { name: 'Satış Faturası', exact: true }).click()
  const tax = page.getByRole('combobox', { name: '1. satır KDV %' })
  await expect(tax).toHaveValue('KDV %12,3456')
  await tax.click()
  await page.getByRole('option', { name: 'KDV %12,3456' }).click()
  await expect(page.getByLabel('1. satır Satır toplamı')).toHaveValue('11.234,56')
  await page.getByRole('combobox', { name: /Cari \(Müşteri\)/ }).click()
  await page.getByRole('listbox').getByRole('option').first().click()
  await page.getByRole('button', { name: 'Oluştur', exact: true }).click()
  await expect(page.getByRole('table', { name: 'Satırlar' })).toContainText('%12,3456')
})

test('faturada varsayılan ve üründen gelen birimler sabittir, KDV elle girilebilir', async ({
  page,
}) => {
  await page.goto('/sales-invoices/new')
  const unit = page.getByRole('textbox', { name: '1. satır Birim', exact: true })
  const quantity = page.getByLabel('1. satır Miktar', { exact: true })
  const price = page.getByLabel('1. satır Birim fiyat')
  const tax = page.getByRole('combobox', { name: '1. satır KDV %' })
  const total = page.getByLabel('1. satır Satır toplamı')
  await expect(quantity).toHaveAccessibleDescription('Adet')
  await expect(unit).toHaveCount(0)
  await quantity.fill('24')
  await price.fill('13.500')
  await expect(price).toHaveAccessibleDescription('TRY')
  await expect(total).toHaveValue('388.800,00')
  await tax.click()
  await page.keyboard.type('12,5')
  await expect(tax).toHaveValue('12,5')
  await expect(tax).toHaveAttribute('aria-expanded', 'false')
  await expect(total).toHaveValue('364.500,00')
  await tax.press('Escape')
  await expect(total).toHaveValue('388.800,00')
  await tax.fill('101')
  await expect(tax).toHaveAttribute('aria-invalid', 'true')
  await tax.fill('2')
  await tax.press('Enter')
  await expect(total).toHaveValue('330.480,00')
  await tax.click()
  await page.getByRole('option', { name: 'KDV %10' }).click()
  await expect(total).toHaveValue('356.400,00')
  await page.getByLabel('1. satır Ürün', { exact: true }).selectOption('st001')
  await expect(unit).toHaveCount(0)
  await expect(quantity).toHaveAccessibleDescription('Torba')
})

test('fatura ve katalogda birleşik alanların iç boşlukları ve görünümü aynıdır', async ({ page }) => {
  const measure = (prefix: string) =>
    Promise.all(
      ['Miktar', 'Birim fiyat', 'Satır toplamı'].map((name) =>
        page.getByRole('textbox', { name: prefix + name, exact: true }).evaluate((input) => {
          const appearance = (el: Element) => {
            const { height, paddingInline, fontWeight, backgroundColor } = getComputedStyle(el)
            return { height, paddingInline, fontWeight, backgroundColor }
          }
          const suffix = input.ariaDescribedByElements?.[0]
          if (!suffix) throw new Error('Birim alanla ilişkilendirilmemiş.')
          return { input: appearance(input), suffix: appearance(suffix) }
        }),
      ),
    )

  await openExample(page, 'InputGroup?ornek=InputGroupInvoice')
  await page.getByRole('checkbox', { name: 'Alanları satır yüksekliğine uydur' }).uncheck()
  const example = await measure('')
  await page.goto('/sales-invoices/new')
  expect(await measure('1. satır ')).toEqual(example)
})
