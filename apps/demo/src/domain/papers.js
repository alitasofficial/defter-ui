import { today, uid, amountSum } from './values'
import { accountTable } from './navigation'
const IN = 'receipts',
  OUT = 'payments'
const asset = 'Alınan Çek ve Senetler',
  liability = 'Verilen Çek ve Senetler'
const total = (a) => amountSum(a, (x) => x.amount)
const names = {
  cancelled: 'İptal edildi',
  held: 'Portföyde',
  sent: 'Ödeme bekliyor',
  bank: 'Bankada tahsilde',
  endorsed: 'Ciro edildi',
  paid: 'Tahsil edildi',
  bounced: 'Karşılıksız',
  returned: 'İade edildi',
}
const status = (d, s = d.status) =>
  s === 'paid' && d.direction === 'out'
    ? 'Ödendi'
    : s === 'bounced' && (d.kind === 'Senet' || d.direction === 'out')
      ? 'Ödenmedi'
      : names[s]
const dir = (d) => (d.direction === 'in' ? 'Alınan' : 'Verilen')
const open = (d) => ['held', 'sent', 'bank'].includes(d.status)
const last = (d) => d.events.at(-1)
const firstTable = (d) => (d.direction === 'in' ? IN : OUT)
const dateOK = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s
export const transactionMethod = (docs, endorse = false) =>
  endorse ? 'Portföyden ciro' : [...new Set(docs.map((d) => d.kind))].join(' / ')
const transaction = (tx, docs, endorse = false) => ({
  ...tx,
  id: uid(),
  bank: '',
  amount: total(docs),
  paperIds: docs.map((d) => d.id),
  paperAccount: endorse || docs[0].direction === 'in' ? asset : liability,
  method: transactionMethod(docs, endorse),
  description: tx.description || docs.map((d) => d.ref).join(' · '),
})
function event(d, status, date, data = {}) {
  d.status = status
  d.events.push({ status, date, ...data })
}
function attach(tx, docs, endorse) {
  for (const d of docs)
    event(d, endorse ? 'endorsed' : d.direction === 'in' ? 'held' : 'sent', tx.date, {
      party: tx.party,
      link: tx.id,
    })
}
const actions = {
  held: ['bank', 'endorsed', 'paid', 'bounced', 'returned', 'cancelled'],
  sent: ['paid', 'bounced', 'returned', 'cancelled'],
  bank: ['paid', 'held', 'bounced', 'returned'],
  endorsed: ['paid', 'held', 'bounced'],
}
function caption(d, s) {
  return {
    cancelled: 'İptal et',
    bank: 'Bankaya ver',
    endorsed: 'Ciro et',
    held: d.status === 'endorsed' ? 'Ciroyu geri al' : 'Bankadan geri al',
    paid: d.status === 'endorsed' ? 'Ödendi olarak kapat' : d.direction === 'in' ? 'Tahsil et' : 'Öde',
    bounced: status(d, 'bounced'),
    returned: d.direction === 'in' ? 'İade et' : 'İade al',
  }[s]
}
function validBackup(t) {
  return (
    t.papers.every(
      (d) =>
        ['in', 'out'].includes(d.direction) &&
        ['Çek', 'Senet'].includes(d.kind) &&
        d.amount > 0 &&
        dateOK(d.due) &&
        dateOK(d.date) &&
        Array.isArray(d.events) &&
        d.events.length &&
        last(d).status === d.status &&
        d.events.every(
          (e, i) =>
            Object.hasOwn(names, e.status) &&
            dateOK(e.date) &&
            (!e.link ||
              t[i ? OUT : firstTable(d)].some((tx) => tx.id === e.link && tx.paperIds?.includes(d.id))),
        ),
    ) &&
    [...t.receipts, ...t.payments].every(
      (tx) =>
        !tx.paperIds ||
        (Array.isArray(tx.paperIds) && tx.paperIds.every((id) => t.papers.some((d) => d.id === id))),
    )
  )
}
function seed(t, name, shift) {
  const now = today(),
    day = (n) => shift(now, n)
  t.papers = []
  const samples = [
    ['Çek', 0, 32000, 6, 'held'],
    ['Senet', 1, 12800, -3, 'held'],
    ['Çek', 2, 25900, 14, 'bank'],
    ['Çek', 3, 18000, 9, 'endorsed'],
    ['Senet', 4, 7600, 35, 'held'],
    ['Çek', 9, 27500, 4, 'sent'],
    ['Senet', 10, 14400, 19, 'sent'],
    ['Çek', 5, 11900, -6, 'paid'],
    ['Senet', 11, 9800, -4, 'paid'],
    ['Çek', 6, 4500, -7, 'bounced'],
    ['Senet', 7, 3500, 2, 'returned'],
  ]
  for (const [i, [kind, p, amount, days, s]] of samples.entries()) {
    const direction = p < 9 ? 'in' : 'out',
      party = t.cariler[p].id,
      date = day(-25 + i),
      due = day(days)
    const d = {
      id: uid(),
      kind,
      ref: (kind === 'Çek' ? 'ÇK-' : 'SN-') + (73001 + i),
      date,
      due,
      amount,
      party,
      direction,
      issuer: p < 9 ? t.cariler[p].name : name,
      bankName: kind === 'Senet' ? '' : i % 2 ? 'Çınar Bankası' : 'Ufuk Bankası',
      events: [],
    }
    t.papers.push(d)
    const make = (key, dt, party, ciro = false) => {
      const tx = transaction(
        { date: dt, party, ref: 'CS-' + (key === IN ? 'T' : 'O') + '-' + (i + 101) },
        [d],
        ciro,
      )
      t[key].unshift(tx)
      attach(tx, [d], ciro)
      return tx
    }
    const key = firstTable(d),
      tx = make(key, date, party)
    if (s === 'endorsed') make(OUT, day(-3), t.cariler[12].id, true)
    if (s === 'bank') event(d, s, day(-2), { bank: t[accountTable][0].id })
    if (s === 'paid') event(d, s, due, { bank: t[accountTable][2].id })
    if (s === 'bounced' || s === 'returned') {
      const rev = {
        ...tx,
        id: uid(),
        date: day(-1),
        ref: tx.ref + '-I',
        method: 'Ters kayıt',
        amount: -amount,
        sourceTable: key,
        source: tx.id,
      }
      t[key].unshift(rev)
      event(d, s, rev.date, { reversals: [{ t: key, id: rev.id }] })
    }
  }
}

export {
  names,
  status,
  dir,
  open,
  last,
  firstTable,
  transaction,
  event,
  attach,
  actions,
  caption,
  validBackup,
  seed,
}
