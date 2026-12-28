import { expect, test, type Page } from '@playwright/test'
import type { Company } from '../src/domain/types'
const storageKey = 'yalcinlar-demo-2541-v1'

async function current(page: Page) {
  const company: Company = await page.evaluate((key) => {
    const db = JSON.parse(localStorage.getItem(key)!)
    return db.companies.find((c: { id: string }) => c.id === db.active)
  }, storageKey)
  return company.tables
}

async function balance(page: Page, id: string, bank = false) {
  const url = page.url()
  await page.goto('/' + (bank ? 'bank-and-cash-accounts' : 'cariler') + '/view/' + id)
  const value = await page.locator('main .cards .stat strong').first().innerText()
  await page.goto(url)
  await expect(page.locator('main .badge').first()).toBeVisible()
  return (
    Number(value.split(' ')[0].replaceAll('.', '').replace(',', '.')) * (value.includes('borç') ? -1 : 1)
  )
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
})

test('çek tahsili bankayı bir defa artırır ve cari bakiyesini korur', async ({ page }) => {
  await page.goto('/papers')
  await page.getByRole('link', { name: 'ÇK-73001' }).click()
  const before = await current(page)
  const paper = before.papers.find((x) => x.ref === 'ÇK-73001')!
  const bank = before['bank-and-cash-accounts'].find((x) => x.type === 'Banka')!.id
  const bankBefore = await balance(page, bank, true),
    partyBefore = await balance(page, paper.party!)
  await page.getByRole('button', { name: 'Bankaya ver' }).click()
  const modal = page.getByRole('dialog')
  await modal.getByLabel('Tahsil bankası').selectOption(bank)
  await modal.getByRole('button', { name: 'Bankaya ver' }).click()
  await expect(page.locator('main .badge')).toHaveText('Bankada tahsilde')
  expect(await balance(page, bank, true)).toBe(bankBefore)
  await page.getByRole('button', { name: 'Tahsil et', exact: true }).click()
  await modal.getByRole('button', { name: 'Tahsil et', exact: true }).click()
  await expect(page.locator('main .badge')).toHaveText('Tahsil edildi')
  await page.reload()
  await expect(page.locator('main .badge')).toHaveText('Tahsil edildi')
  expect((await balance(page, bank, true)) - bankBefore).toBeCloseTo(paper.amount!, 2)
  expect(await balance(page, paper.party!)).toBe(partyBefore)
  await expect(page.getByRole('button', { name: 'Tahsil et', exact: true })).toHaveCount(0)
})

test('ciro geri alma ve iptal ilgili carilere ayrı ters kayıtlar yazar', async ({ page }) => {
  await page.goto('/papers')
  await page.getByRole('link', { name: 'ÇK-73004' }).click()
  const before = await current(page)
  const paper = before.papers.find((x) => x.ref === 'ÇK-73004')!
  const recipient = paper.events!.at(-1)!.party!
  const recipientBefore = await balance(page, recipient),
    partyBefore = await balance(page, paper.party!)
  const modal = page.getByRole('dialog')
  for (const [name, status] of [
    ['Ciroyu geri al', 'Portföyde'],
    ['İptal et', 'İptal edildi'],
  ]) {
    await page.getByRole('button', { name: 'Diğer işlemler' }).click()
    await page.getByRole('button', { name, exact: true }).click()
    await modal.getByRole('button', { name, exact: true }).click()
    await expect(page.locator('main .badge')).toHaveText(status)
  }
  await page.reload()
  await expect(page.locator('main .badge')).toHaveText('İptal edildi')
  const after = await current(page)
  expect((await balance(page, recipient)) - recipientBefore).toBeCloseTo(-paper.amount!, 2)
  expect((await balance(page, paper.party!)) - partyBefore).toBeCloseTo(paper.amount!, 2)
  expect(
    after.papers
      .find((x) => x.id === paper.id)!
      .events!.slice(-2)
      .map((e) => e.reversals?.[0].t),
  ).toEqual(['payments', 'receipts'])
})
test('çek cirosu ve hesap geçmişi çek modülünde kalır', async ({ page }) => {
  await page.goto('/papers')
  await page.getByRole('link', { name: 'ÇK-73001' }).click()
  await page.getByRole('button', { name: 'Ciro et', exact: true }).click()
  await expect(page).toHaveURL('/papers/out')
  await expect(page.locator('#rail [aria-current="page"]')).toHaveAttribute('href', '/papers')
  await expect(page.locator('.crumb [aria-current="page"]')).toHaveText('Yeni verilen çek / senet')
  await expect(page.getByRole('checkbox', { name: /ÇK-73001/ })).toBeChecked()
  const party = page.getByRole('combobox', { name: /Cari \(/ })
  await party.fill('CR-002')
  await page.getByRole('option', { name: /Koruçatı/ }).click()
  await expect(page.getByRole('checkbox', { name: /ÇK-73001/ })).toBeChecked()
  await page.getByRole('button', { name: 'Oluştur', exact: true }).click()
  await expect(page.locator('main .badge')).toHaveText('Ciro edildi')
  await expect(page).toHaveURL(/\/papers\/view\//)
  await expect(page.locator('main a[href^="/payments"]')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('main .badge')).toHaveText('Ciro edildi')
  await expect(page.locator('main a[href^="/receipts/view/"]')).toHaveCount(1)
})

test('birden fazla verilen senet ve yeni belge bağlantısı aynı modülde kalır', async ({ page }) => {
  await page.goto('/papers/out')
  const party = page.getByRole('combobox', { name: /Cari \(/ })
  await party.fill('CR-003')
  await page.getByRole('option', { name: /Narçizgi/ }).click()
  const method = page.getByRole('combobox', { name: 'İşlem yöntemi' })
  await method.selectOption('Senet')
  await page.getByRole('button', { name: 'Belge ekle' }).click()
  for (let i = 0; i < 2; i++) {
    await page
      .getByRole('textbox', { name: 'Belge no', exact: true })
      .nth(i)
      .fill('SN-YENİ-' + i)
    await page
      .getByLabel(/^Vade tarihi/)
      .nth(i)
      .fill('2035-01-10')
    await page.getByRole('textbox', { name: 'Tutar (₺)', exact: true }).nth(i).fill('245,20')
  }
  await page.getByRole('button', { name: 'Oluştur ve yeni' }).click()
  await expect(page.getByRole('status')).toContainText('2 belge kaydedildi')
  await expect(page).toHaveURL('/papers/out')
  await expect(method).toHaveValue('Senet')
  await page.getByRole('link', { name: 'Geri', exact: true }).click()
  await expect(page.locator('main h1')).toHaveText('Çek ve Senetler')
  await expect(page.getByRole('link', { name: /SN-YENİ-/ })).toHaveCount(2)
})

test('virman kaynak bakiyeyi aşamaz, iki taraf toplamını korur', async ({ page }) => {
  await page.goto('/contact-moves')
  await page.getByRole('link', { name: 'Yeni virman' }).click()
  await page.getByLabel('Kaynak cari').selectOption('cr001')
  await page.getByLabel('Hedef cari').selectOption('cr002')
  await page.getByLabel(/Tutar/).fill('100000000')
  await expect(page.getByText('Tutar kaynak bakiyeyi aşıyor.')).toBeVisible()
  await page.getByRole('button', { name: 'Oluştur', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: /Kaynak bakiyeyi aşamazsınız/ })).toBeVisible()
  await page.getByLabel(/Tutar/).fill('32,15')
  await page.getByRole('button', { name: 'Oluştur', exact: true }).click()
  await expect(page.locator('main h1')).toHaveText(/^VR-/)
  await expect(page.locator('.grid-two')).toContainText('32,15 ₺ borç')
  await expect(page.locator('.grid-two')).toContainText('32,15 ₺ alacak')
  const a = await balance(page, 'cr001'),
    b = await balance(page, 'cr002')
  await page.getByRole('button', { name: 'Diğer işlemler' }).click()
  await page.getByRole('button', { name: 'Sil', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sil' }).click()
  await expect(page.locator('main h1')).toHaveText('Mahsup ve Virman')
  await page.locator('main tbody a[data-main-link]').first().click()
  await expect(page.locator('main .badge').first()).toBeVisible()
  expect((await balance(page, 'cr001')) - a).toBeCloseTo(32.15)
  expect((await balance(page, 'cr002')) - b).toBeCloseTo(-32.15)
})

test('kayıt ayrıntılarında yalnızca demodaki sayfalara işlem başlatılır', async ({ page }) => {
  await page.goto('/cariler/view/cr001')
  await expect(page.getByRole('button', { name: 'Satış Faturası', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tahsilat', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Ödeme|Satın Alma Faturası/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Diğer işlemler' }).click()
  await expect(page.locator('.popover:visible')).not.toContainText('Manuel cari hareketi')
  await page.goto('/sales-invoices')
  await page.locator('main tbody a[data-main-link]').first().click()
  await expect(page.locator('main h1')).toHaveText(/^SF-/)
  await expect(page.locator('main')).not.toContainText('Sevkiyat oluştur')
  await expect(page.locator('main')).not.toContainText('Paket listesi')
  await expect(page.locator('main')).not.toContainText('Alacak Dekontu oluştur')
  await page.goto('/inventory-items/view/st001')
  await expect(page.getByRole('link', { name: 'Stok hareketleri' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Satın Alma Faturası/ })).toHaveCount(0)
  await page.getByRole('link', { name: 'Stok hareketleri' }).click()
  await expect(page.locator('main h1')).toBeVisible()
  await expect(
    page.locator('main a[href^="/stock-adjustments"],main a[href^="/purchase-invoices"]'),
  ).toHaveCount(0)
})
