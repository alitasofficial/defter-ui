import { expect, it } from 'vitest'
import { model } from '../src/domain/model'
import { fresh } from '../src/domain/storage'
import { decimal, parseNumber } from '../src/domain/values'
import { draftLine, readLines } from '../src/features/documents/lines'
import { copyReceipt } from '../src/features/records/actions'

it('tahsilat kopyası döviz girişini korur, eski fatura ve mahsup tutarını taşımaz', () => {
  const copy = copyReceipt(
    {
      id: 'original',
      ref: 'TH-1',
      party: 'customer',
      description: 'Elle girilen açıklama',
      bank: 'account',
      currency: 'USD',
      rate: 42,
      foreignAmount: 100,
      targetCurrency: 'EUR',
      targetRate: 50,
      targetAmount: 84,
      amount: 4200,
      applied: 4100,
      invoice: 'invoice',
      sourceTable: 'sales-invoices',
      source: 'invoice',
    },
    { get: () => ({ id: 'invoice', ref: 'SF-1' }), nextRef: () => 'TH-2' },
    '2026-12-29',
  )
  expect(copy).toMatchObject({
    ref: 'TH-2',
    date: '2026-12-29',
    party: 'customer',
    description: 'Elle girilen açıklama',
    bank: 'account',
    currency: 'USD',
    rate: 42,
    foreignAmount: 100,
    targetCurrency: 'EUR',
    targetRate: 50,
  })
  for (const key of ['id', 'invoice', 'applied', 'targetAmount', 'sourceTable', 'source'])
    expect(copy).not.toHaveProperty(key)
})

it('günlük kur değişince kaydedilmiş tahsilatın döviz tutarı yeniden hesaplanmaz', () => {
  const company = fresh('Döviz', false)
  const date = '2026-12-29'
  company.tables.cariler.push({ id: 'cari', currency: 'USD', opening: 1300000, openingRate: 40 })
  company.tables.receipts.push({
    id: 'receipt',
    date,
    party: 'cari',
    bank: 'bank',
    currency: 'TRY',
    amount: 150000,
    targetCurrency: 'USD',
    targetRate: 51.5,
    targetAmount: 2912.62,
  })
  const { fx, books } = model(company)
  expect(fx.native('cari')).toBe(29587.38)
  company.tables['exchange-rates'] = [{ id: 'new-rate', name: 'USD', date, rate: 60 }]
  expect(fx.rate('USD', date)).toBe(60)
  expect(fx.native('cari')).toBe(29587.38)
  expect(fx.native('cari', date, 'receipt')).toBe(32500)
  expect(books.bank('bank')).toBe(150000)
})

it('faturada kalan döviz, her kısmi tahsilatta cariye işlenen tutarı dikkate alır', () => {
  const company = fresh('Döviz', false)
  const invoice = { id: 'sf', party: 'cari', currency: 'USD', rate: 40, foreignAmount: 1, amount: 40 }
  company.tables.cariler.push({ id: 'cari', currency: 'USD' })
  company.tables['sales-invoices'].push(invoice)
  for (const id of ['a', 'b']) {
    company.tables.receipts.push({
      id,
      invoice: invoice.id,
      party: invoice.party,
      amount: 1,
      currency: 'TRY',
      targetCurrency: 'USD',
      targetRate: 40,
      targetAmount: 0.03,
    })
  }
  const { fx } = model(company)
  expect(fx.openUnits(invoice)).toBe(0.94)
  expect(fx.openUnits(invoice, 'b')).toBe(0.97)
})

it('taslakta yarım girişi sıfırdan ve boş bırakılabilen alandan ayırır', () => {
  const line = draftLine({ description: 'Ürün', price: 100 })
  const [invoice] = readLines('sales-invoices', [{ ...line, qty: '0', discount: '10,', tax: '' }], '')
  expect(invoice.qty).toBeNaN()
  expect(invoice.discount).toBeNaN()
  expect(invoice.tax).toBe(0)
  const [entry] = readLines('journal-entries', [{ ...line, credit: '12,' }], '')
  expect(entry.debit).toBe(0)
  expect(entry.credit).toBeNaN()
})

it('KDV oranının dört basamağını da korur, daha uzun girişi yuvarlamaz', () => {
  const line = draftLine({ description: 'Ürün', price: 100, tax: 12.3456 })
  expect(readLines('sales-invoices', [line], '', true)[0].tax).toBe(12.3456)
  expect(() => readLines('sales-invoices', [{ ...line, tax: '12,34567' }], '', true)).toThrow('KDV')
})

it('fatura ve yevmiye aynı metni aynı büyüklükte yorumlar', () => {
  const line = draftLine({ account: 'Kasa', description: 'Ürün' })
  const [invoice] = readLines('sales-invoices', [{ ...line, qty: '1.234', price: '1,234' }], '', true)
  const [entry] = readLines('journal-entries', [{ ...line, debit: '1.234' }], '', true)
  expect(invoice).toMatchObject({ qty: 1234, price: 1.234 })
  expect(entry.debit).toBe(invoice.qty)
  expect(() => readLines('journal-entries', [{ ...line, debit: '1,234' }], '', true)).toThrow('Borç')
  expect(() => readLines('sales-invoices', [{ ...line, price: '2', tax: '101' }], '', true)).toThrow(
    'KDV',
  )
  expect(decimal('1,2345678', 6)).toBeNaN()
  expect(decimal('-1.200')).toBeNaN()
  expect(decimal('-1.200', 2, true)).toBe(-1200)
  expect(parseNumber('1.234')).toBe(1.234)
})
