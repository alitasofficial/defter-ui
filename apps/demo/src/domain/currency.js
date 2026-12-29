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
  // Use the stored units on each leg. Older entries without units keep their date-based conversion.
  function nativeCents(id, c, { r, value, table }) {
    if (c === 'TRY') return value
    const target =
      (table === 'contact-moves' && r.toParty === id) ||
      (table === 'receipts' && r.targetCurrency === c && r.targetAmount != null)
    const cur = target ? r.targetCurrency : r.currency
    const units = target ? r.targetAmount : r.foreignAmount
    if (cur === c && units != null && table !== 'cariler')
      return Math.sign(value) * Math.abs(Math.round(units * 100))
    const fx = target ? r.targetRate : r.rate
    return Math.round(value / (cur === c ? fx || r.openingRate || rate(c, r.date) : rate(c, r.date)))
  }
  function native(id, to = '9999-12-31', omit = '') {
    const c = code(id)
    return (
      Books.entriesForParty(id, to).reduce(
        (sum, entry) => sum + (entry.r.id === omit ? 0 : nativeCents(id, c, entry)),
        0,
      ) / 100
    )
  }
  // Sum the actual credits, not the TL remainder divided by the invoice rate: each
  // partial payment has already been rounded independently in the customer's currency.
  function openUnits(invoice, omit = '') {
    const { id, currency, party } = invoice
    return (
      Books.entriesForParty(party).reduce((sum, entry) => {
        const { r, table } = entry
        if (
          (table === 'sales-invoices' && r.id === id) ||
          (table === 'receipts' && r.invoice === id && r.id !== omit)
        )
          return sum + nativeCents(party, currency, entry)
        return sum
      }, 0) / 100
    )
  }
  const balanceText = (v, c) =>
    show(Math.abs(v), c) + (v > 0 ? ' alacağımız' : v < 0 ? ' borcumuz' : ' · kapalı')
  return { codes, code, rate, show, native, openUnits, balanceText }
}
