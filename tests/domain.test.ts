import { describe, expect, it, vi } from 'vitest'
import { fresh, backupText, restore } from '../src/domain/storage'
import { model } from '../src/domain/model'
import { calc, decimal, rnd, norm } from '../src/domain/values'
import { tableKeys, reportKeys } from '../src/domain/navigation'
import { csvText } from '../src/domain/files'

describe('HTML demosu ile uyumluluk', () => {
  it('tüm modüller ve kuruş bazında bilanço', { timeout: 10000 }, () => {
    vi.useFakeTimers().setSystemTime(new Date('2026-12-27T12:00Z'))
    try {
      const c = fresh(),
        { rows, books } = model(c)
      expect(tableKeys).toHaveLength(46)
      expect(rows('sales-invoices')).toHaveLength(48)
      expect(rows('cariler')).toHaveLength(19)
      const s = books.summary('', '2026-12-27')
      const sum = (lines: [string, number][]) => rnd(lines.reduce((n, [, a]) => n + a, 0))
      expect(s.profit).toBe(234326.58)
      expect(sum(s.assets)).toBe(2857663.35)
      expect(sum(s.assets)).toBe(rnd(sum(s.liabilities) + sum(s.equity)))
      expect(sum(s.liabilities)).toBe(1009070.07)
      expect(
        books.ledger().reduce((n, e) => n + Math.round(100 * e.debit) - Math.round(100 * e.credit), 0),
      ).toBe(0)
      for (const k of reportKeys) {
        const result = books.report(k.replace(/-list$/, ''))
        expect(result.headers.length, k).toBeGreaterThan(1)
      }
    } finally {
      vi.useRealTimers()
    }
  })
  it('yedekleme ve doğrulama', () => {
    for (const c of [fresh(), fresh('Boş', false)]) {
      const copy = restore(backupText(c), 1)
      expect(copy.id).not.toBe(c.id)
      expect(copy.tables).toEqual(c.tables)
    }
    expect(() => restore('{"__proto__":{}}', 1)).toThrow()
  })
  it('Türkçe arama, tutar, iskonto ve CSV', () => {
    expect(norm('İĞDE ıŞık')).toBe('igde isik')
    expect(decimal('1.240,75')).toBe(1240.75)
    expect(decimal('1,250', 3)).toBe(1.25)
    expect(decimal('1a3')).toBeNaN()
    expect(calc([{ qty: 2, price: 100, discount: 10, tax: 20 }])).toEqual({
      net: 180,
      tax: 36,
      amount: 216,
    })
    expect(csvText([['=2+2', 'A"B', -1]])).toContain(`"'=2+2";"A""B";"-1"`)
  })
})

describe('eski şirket yedeklerinde gizli kayıtların etkisi', () => {
  it('sayım farkı yalnız işlenmiş sayımda stok bakiyesine girer', () => {
    const company = fresh()
    const count = company.tables['stock-counts'][0]
    const line = count.lines![0]
    const stock = () => model(restore(backupText(company), 1)).books.stock(line.item)
    const original = stock()
    line.qty = 3.125
    line.counted = line.system! + line.qty
    expect(stock()).toBe(original)
    count.status = 'posted'
    expect(stock()).toBeCloseTo(original + 3.125, 3)
    count.status = 'cancelled'
    expect(stock()).toBe(original)
  })

  it('eski hareketi sınıflandıran masraf hesap bakiyesinden ikinci defa düşülmez', () => {
    const company = fresh()
    const expense = company.tables.expenses[0]
    const balance = () => model(restore(backupText(company), 1)).books.bank(expense.bank)
    const original = balance()
    company.tables.expenses = []
    expect(balance()).toBe(original)
    company.tables.expenses.push({ ...expense, amount: expense.amount! + 1 })
    expect(balance).toThrow('geçerli bir yedek')
  })

  it('sevkiyat ve tomruk verilerinin bağlı kayıtları yedekte doğrulanır', () => {
    const company = fresh()
    const shipment = company.tables.shipments[0]
    const invoice = company.tables['sales-invoices'].find((row) => row.id === shipment.invoice)!
    expect(model(company).references('sales-invoices', invoice.id)).toContainEqual([
      'shipments',
      shipment,
    ])
    const restored = () => restore(backupText(company), 1)
    const validId = shipment.vehicle
    shipment.vehicle = 'missing'
    expect(restored).toThrow()
    shipment.vehicle = validId
    expect(restored().tables.shipments).toEqual(company.tables.shipments)
    const receipt = company.tables.timber.find((row) => row.kind === 'receipts')!
    receipt.lines![0].qty = 100000
    expect(restored).toThrow()
    receipt.lines![0].qty = 1
    receipt.lines![0].source = 'missing'
    expect(restored).toThrow()
  })
})
