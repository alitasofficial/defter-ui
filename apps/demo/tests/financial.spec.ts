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
