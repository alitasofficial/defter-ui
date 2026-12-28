import { describe, expect, it } from 'vitest'
import { aliases, catalog, demoReports, demoUrl, moduleIds, parseRoute } from '../src/domain/navigation'

describe('TanStack sayfa adresleri', () => {
  it.each([
    ['summary-view', '/'],
    ['#summary-view/period', '/period'],
    ['/#tabs-form', '/modules'],
    ['tabs-form?tab=order', '/modules?tab=order'],
    ['#customer-form', '/cariler/new'],
    ['/#cariler/view/cr001?tab=details', '/cariler/view/cr001?tab=details'],
    ['#/papers/out', '/papers/out'],
    ['sales-invoice-lines', '/sales-invoices/lines'],
    ['balance-sheet-list', '/reports/balance-sheet-list'],
    ['themes', '/settings/themes'],
    ['business-details-form', '/settings/business-details-form'],
    ['settings/', '/settings'],
    ['reports/', '/reports'],
    ['payment-form', '/'],
    ['#sales-orders/view/old', '/'],
  ])('%s → %s', (source, expected) => {
    expect(demoUrl(source)).toBe(expected)
    expect(demoUrl(expected)).toBe(expected)
  })

  it('eski adreslerin hedefi tekrar çözüldüğünde aynı kalır', () => {
    for (const path of [
      ...moduleIds,
      ...Object.keys(aliases),
      ...Object.keys(catalog),
      ...demoReports,
    ]) {
      const url = demoUrl(path)
      expect(url, path).not.toMatch(/#|^\/tabs-form|^\/summary-view|^\/\//)
      expect(demoUrl(url), path).toBe(url)
    }
  })

  it('kayıt kimliğini, sıfırları ve metindeki soru işaretlerini korur', () => {
    const target = demoUrl('/#cariler/view/001?tab=details&q=%C4%B0l%C3%A7e?&code=0002')
    const route = parseRoute(target)
    expect(route).toMatchObject({ key: 'cariler', action: 'view', id: '001' })
    expect([...route.query]).toEqual([
      ['tab', 'details'],
      ['q', 'İlçe?'],
      ['code', '0002'],
    ])
  })
})
