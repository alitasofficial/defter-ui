import { today } from './values'
export function createCurrency({ get, rows, money, num }, Books) {
  const defaults = { TRY: 1, USD: 40, EUR: 45, GBP: 50 }
  const codes = Object.keys(defaults)
  const code = (id) => get('cariler', id)?.currency || 'TRY'
  function rate(c, d = today()) {
    if (c === 'TRY') return 1
    return (
      Number(
        rows('exchange-rates')
          .filter((r) => r.name === c && r.date <= d && r.rate > 0)
          .sort((a, b) => b.date.localeCompare(a.date))[0]?.rate,
      ) ||
      defaults[c] ||
      1
    )
  }
  const show = (v, c) => (c && c !== 'TRY' ? num(v) + ' ' + c : money(v))
  function native(id, to = '9999-12-31', omit = '') {
    const c = code(id)
    return (
      Books.entriesForParty(id, to).reduce((sum, { r, value, table }) => {
        if (r.id === omit) return sum
        const target = table === 'contact-moves' && r.toParty === id
        const cur = target ? r.targetCurrency : r.currency,
          fx = target ? r.targetRate : r.rate
        const units = target ? r.targetAmount : r.foreignAmount
        if (c === 'TRY') return sum + value
        if (cur === c && units != null && table !== 'cariler')
          return sum + Math.sign(value) * Math.abs(Math.round(units * 100))
        return (
          sum +
          Math.round(value / (cur === c ? fx || r.openingRate || rate(c, r.date) : rate(c, r.date)))
        )
      }, 0) / 100
    )
  }
  const balanceText = (v, c) =>
    show(Math.abs(v), c) + (v > 0 ? ' alacağımız' : v < 0 ? ' borcumuz' : ' · kapalı')
  return { codes, code, rate, show, native, balanceText }
}
