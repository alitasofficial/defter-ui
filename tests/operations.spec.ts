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
  await page.goto('/#' + (bank ? 'bank-and-cash-accounts' : 'cariler') + '/view/' + id)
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
  await page.goto('/#papers')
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
  await page.goto('/#papers')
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
test('sayım taslaktır, yalnız fark işlenir ve iptal ile eski stok döner', async ({ page }) => {
  const stock = async () => {
    await page.goto('/#inventory-items/view/st001')
    await expect(page.locator('main h1')).toHaveText(/Portland/)
    return (await page.locator('.stat strong').first().innerText()).split(' ')[0]
  }
  const old = await stock()
  await page.goto('/#stock-counts/new')
  await page.getByRole('combobox', { name: 'Ürün' }).selectOption('st001')
  await page.getByLabel('Sayılan').fill('123,125')
  await page.getByRole('button', { name: 'Taslağı kaydet' }).click()
  const badge = page.locator('main .badge')
  await expect(badge).toHaveText('Taslak')
  const url = page.url()
  expect(await stock()).toBe(old)
  for (const [action, status, amount] of [
    ['Stoka işle', 'İşlendi', '123,125'],
    ['Sayımı iptal et', 'İptal edildi', old],
  ]) {
    await page.goto(url)
    await page.getByRole('button', { name: action }).click()
    await page.getByRole('dialog').getByRole('button', { name: action }).click()
    await expect(badge).toHaveText(status)
    expect(await stock()).toBe(amount)
  }
})

test('fatura ile sevkiyat ve paket listesi birbirine bağlıdır', async ({ page }) => {
  await page.goto('/#sales-invoices')
  await page.locator('tbody a[data-main-link]').first().click()
  await expect(page.locator('h1')).toHaveText(/^SF-/)
  const ref = await page.locator('h1').innerText()
  await page.getByRole('link', { name: 'Sevkiyat oluştur' }).click()
  await expect(
    page.getByRole('combobox', { name: 'Fatura', exact: true }).locator('option:checked'),
  ).toContainText(ref)
  await page.getByRole('combobox', { name: 'Araç', exact: true }).selectOption({ index: 1 })
  await page.getByLabel(/Nakliye bedeli/).fill('1.740,55')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.locator('main h1')).toHaveText(/^SVK-/)
  const shipment = await page.locator('main h1').innerText()
  await page.getByRole('button', { name: 'Ödendi işaretle' }).click()
  await expect(page.getByRole('button', { name: 'Ödenmedi işaretle' })).toBeVisible()
  await page.getByRole('link', { name: 'Paket listesi' }).click()
  await expect(page.locator('main h1')).toHaveText('Paket listesi')
  await expect(page.locator('main')).toContainText(ref)
  await expect(page.getByRole('link', { name: shipment })).toBeVisible()
  await expect(page.locator('main table')).not.toContainText('₺')
})

test('manuel çıkışı masraf olarak sınıflandırmak ikinci kez bakiyeden düşmez', async ({ page }) => {
  await page.goto('/#account-movements/new?bank=bk001')
  await page.getByLabel('Hareket yönü').selectOption('out')
  await page.getByLabel(/Tutar/).fill('476,25')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.locator('main h1')).toHaveText(/^HH-/)
  const before = await balance(page, 'bk001', true)
  await page.getByRole('link', { name: 'Masraf olarak sınıflandır' }).click()
  await page.getByRole('combobox', { name: 'Kategori', exact: true }).selectOption('Bakım')
  await expect(page.getByLabel(/Tutar/)).toBeDisabled()
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.locator('main h1')).toHaveText(/^MS-/)
  expect(await balance(page, 'bk001', true)).toBe(before)
  await page.reload()
  await expect(page.getByRole('link', { name: /^HH-/ }).first()).toBeVisible()
})

test('virman kaynak bakiyeyi aşamaz, iki taraf toplamını korur', async ({ page }) => {
  await page.goto('/#contact-moves')
  await page.getByRole('link', { name: 'Yeni virman' }).click()
  await page.getByLabel('Kaynak cari').selectOption('cr001')
  await page.getByLabel('Hedef cari').selectOption('cr002')
  await page.getByLabel(/Tutar/).fill('100000000')
  await expect(page.getByText('Tutar kaynak bakiyeyi aşıyor.')).toBeVisible()
  await page.getByRole('button', { name: 'Virman kaydet' }).click()
  await expect(page.getByRole('status').filter({ hasText: /Kaynak bakiyeyi aşamazsınız/ })).toBeVisible()
  await page.getByLabel(/Tutar/).fill('32,15')
  await page.getByRole('button', { name: 'Virman kaydet' }).click()
  await expect(page.locator('main h1')).toHaveText(/^VR-/)
  await expect(page.locator('.grid-two')).toContainText('32,15 ₺ borç')
  await expect(page.locator('.grid-two')).toContainText('32,15 ₺ alacak')
  const a = await balance(page, 'cr001'),
    b = await balance(page, 'cr002')
  await page.getByRole('button', { name: 'Sil', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sil' }).click()
  await expect(page.locator('main h1')).toHaveText('Mahsup ve Virman')
  await page.locator('main tbody a[data-main-link]').first().click()
  await expect(page.locator('main .badge').first()).toBeVisible()
  expect((await balance(page, 'cr001')) - a).toBeCloseTo(32.15)
  expect((await balance(page, 'cr002')) - b).toBeCloseTo(-32.15)
})

test('tomruk gelişinde parti bakiyesi ve bağlı alım korunur', async ({ page }) => {
  await page.goto('/#timber/new/receipts')
  await page.getByLabel('Şoför').fill('Deneme Şoförü')
  await page.getByRole('combobox', { name: /Kalan/ }).selectOption({ index: 1 })
  const qty = page.getByLabel(/Miktar/)
  await qty.fill('10000')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.getByRole('status')).toContainText('aşıldı')
  await qty.fill('1,125')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.locator('main h1')).toHaveText(/Gelen Tomruk/)
  await page.getByRole('link', { name: /^OGM-/ }).first().click()
  await expect(page.locator('main h1')).toHaveText(/OGM Tomruk Alımı/)
  await page.getByRole('button', { name: 'Sil', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sil', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText(/bağlı alım veya parti silinemez/)
})
