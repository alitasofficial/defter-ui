import { describe, expect, it } from 'vitest'
import { datePeriodRange } from '../src/datePeriods'

describe('Tarih kısayolları', () => {
  it('tüm zamanlarda iki sınırı da kaldırır', () => {
    expect(datePeriodRange('all')).toEqual({ from: '', to: '' })
  })

  it('günün başında ve sonunda aynı yerel takvim gününü kullanır', () => {
    for (const hour of [0, 23]) {
      const today = new Date(2025, 0, 3, hour, 30)
      expect(datePeriodRange('today', today)).toEqual({ from: '2025-01-03', to: '2025-01-03' })
    }
  })

  it('son 7 ve 30 güne bugünü dahil eder, verilen tarihi değiştirmez', () => {
    const today = new Date(2025, 0, 3)
    expect(datePeriodRange('last7', today)).toEqual({ from: '2024-12-28', to: '2025-01-03' })
    expect(datePeriodRange('last30', today)).toEqual({ from: '2024-12-05', to: '2025-01-03' })
    expect(today).toEqual(new Date(2025, 0, 3))
  })

  it('verilen iş gününü saat dilimi kayması olmadan tüm dönemlere uygular', () => {
    const day = '2024-03-01'
    expect(datePeriodRange('today', day)).toEqual({ from: day, to: day })
    expect(datePeriodRange('last7', day)).toEqual({ from: '2024-02-24', to: day })
    expect(datePeriodRange('last30', day)).toEqual({ from: '2024-02-01', to: day })
    expect(datePeriodRange('week', day)).toEqual({ from: '2024-02-26', to: '2024-03-03' })
    expect(datePeriodRange('month', day)).toEqual({ from: day, to: '2024-03-31' })
  })

  it('haftayı yıl sınırında da pazartesiden pazara alır', () => {
    for (const today of [new Date(2024, 11, 30), new Date(2025, 0, 1), new Date(2025, 0, 5)]) {
      expect(datePeriodRange('week', today)).toEqual({ from: '2024-12-30', to: '2025-01-05' })
    }
  })

  it('artık yılın şubat ayının tamamını kapsar', () => {
    expect(datePeriodRange('month', new Date(2024, 1, 15))).toEqual({
      from: '2024-02-01',
      to: '2024-02-29',
    })
  })
})
