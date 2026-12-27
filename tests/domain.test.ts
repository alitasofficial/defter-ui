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
