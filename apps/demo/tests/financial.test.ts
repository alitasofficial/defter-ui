import { expect, it } from 'vitest'
import { decimal, parseNumber } from '../src/domain/values'
import { draftLine, readLines } from '../src/features/documents/lines'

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
