import { today } from './values'
import { title, single } from './navigation'
import { moveKind } from './moves'
// Offline demo. Public amounts are TL; all postings and report sums use integer kuruş.
// No DOM or persistent caches. Report strings are plain text; the renderer escapes cells.
export function createBooks({ get, rows, fmt, num }) {
  const moveLine = (r, id) =>
    [
      legs(r).find((l) => l.party === id)?.value > 0 ? 'Borç' : 'Alacak',
      name(PARTY, r.party === id ? r.toParty : r.party),
      r.description,
    ]
      .filter(Boolean)
      .join(' · ')

  const START = '0001-01-01',
    END = '9999-12-31'
  const BANK = 'bank-and-cash-accounts',
    PARTY = 'cariler',
    ITEM = 'inventory-items'
  const SALE = 'sales-invoices',
    BUY = 'purchase-invoices',
    SR = 'credit-notes',
    PR = 'debit-notes'
  const IN = 'receipts',
    OUT = 'payments',
    MOVE = 'inter-account-transfers'
  const AMV = 'account-movements',
    PMV = 'party-movements',
    EXP = 'expenses'
  const adjustments = ['stock-adjustments', 'stock-counts']
  const tracked = (id) => id && get(ITEM, id)?.kind !== 'service'
  const CM = 'contact-moves'
  const FEE = 'late-payment-fees',
    WH = 'withholding-tax-receipts'
  const MAKE = 'production-orders',
    LOSS = 'inventory-write-offs',
    J = 'journal-entries'
  const FIX = 'fixed-assets',
    INT = 'intangible-assets',
    INV = 'investments'
  const DEP = 'depreciation-entries',
    AM = 'amortization-entries',
    CAP = 'capital-accounts'
  const CLAIM = 'expense-claims',
    PAY = 'payslips',
    TIME = 'billable-time'
  const n = (x) => (Number.isFinite(+x) ? +x : 0)
  const cents = (x) => Math.sign(n(x)) * Math.round(Math.abs(n(x)) * 100 + 1e-8)
  const tl = (x) => (x ? x / 100 : 0)
  const qty = (x) => +n(x).toFixed(8)
  const quantity = (x) =>
    num(qty(x), 8)
      .replace(/([.,]\d*?)0+$/, '$1')
      .replace(/[.,]$/, '')
  const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0)
  const add = (map, key, v) => map.set(key, (map.get(key) || 0) + v)
  const date = (r) => r.date || START
  const showDate = (d) => (!d ? '—' : d === START ? 'Açılış' : fmt(d))
  const byDate = (a, b) => date(a).localeCompare(date(b))
  const all = (key) => rows(key) || []
  const upTo = (key, to) => all(key).filter((r) => date(r) <= to)
  const name = (key, id) => (id ? get(key, id)?.name || 'Kayıt bulunamadı' : 'Belirtilmemiş')
  const label = (r) => r.name || r.code || 'Adsız'
  const amount = (r) => cents(r.amount)
  const netLine = (l) => cents(n(l.qty) * n(l.price) * (1 - n(l.discount) / 100))
  // Preserve the saved document totals, even if its line rounding differs by a kuruş.
  function invoice(r) {
    const lines = (r.lines || []).map((l) => {
      const net = cents(tl(netLine(l)) * (r.rate || 1))
      return { l, net, tax: cents((tl(net) * n(l.tax)) / 100) }
    })
    const rawNet = sum(lines, (x) => x.net),
      rawTax = sum(lines, (x) => x.tax)
    const tax = r.tax == null ? rawTax : cents(r.tax)
    const total = r.amount == null ? (r.net == null ? rawNet : cents(r.net)) + tax : amount(r)
    const net = total - tax
    if (lines.length) {
      const largest = (field) =>
        lines.reduce((a, b) => (Math.abs(a[field]) >= Math.abs(b[field]) ? a : b))
      largest('net').net += net - rawNet
      largest('tax').tax += tax - rawTax
    } else lines.push({ l: { description: r.description }, net, tax })
    return { net, tax, total, lines }
  }

  // Signed cash and trade movements are also used by the subsidiary statements.
  function cash(to, id) {
    const list = []
    function push(bank, r, table, value) {
      if ((!id || bank === id) && bank) list.push({ bank, r, table, date: date(r), value })
    }
    for (const r of all(BANK)) push(r.id, { ...r, date: START }, BANK, cents(r.opening))
    for (const t of [IN, OUT, MOVE])
      for (const r of upTo(t, to)) {
        push(r.bank, r, t, (t === IN ? 1 : -1) * amount(r))
        if (t === MOVE) push(r.toBank, r, t, amount(r))
      }
    for (const r of all('papers'))
      for (const e of r.events)
        if (e.status === 'paid' && e.bank)
          push(e.bank, { ...r, date: e.date }, 'papers', (r.direction === 'in' ? 1 : -1) * amount(r))
    for (const r of upTo(AMV, to)) push(r.bank, r, AMV, (r.side === 'in' ? 1 : -1) * amount(r))
    for (const r of upTo(EXP, to)) if (!r.source) push(r.bank, r, EXP, -amount(r))
    return list.filter((x) => x.date <= to)
  }
  const entriesForBank = (id, to = END) => cash(to, id).sort(byDate)
  function bank(id, through = END) {
    return id ? tl(sum(cash(through, id), (x) => x.value)) : 0
  }
  const tradeSigns = new Map([
    [SALE, 1],
    [BUY, -1],
    [SR, -1],
    [PR, 1],
    [FEE, 1],
    [WH, -1],
    [IN, -1],
    [OUT, 1],
  ])
  // One contact record, two opposite signed legs. Never pass these through cash().
  function legs(r) {
    const v = (r.balanceType === 'credit' ? 1 : -1) * amount(r)
    return [
      { party: r.party, supplier: r.balanceType === 'credit', value: v },
      { party: r.toParty, supplier: r.balanceType !== 'debit', value: -v },
    ]
  }
  function trades(to, id) {
    const list = []
    for (const r of all(PARTY)) {
      const value = cents(r.opening)
      if (value && (!id || id === r.id) && START <= to)
        list.push({ party: r.id, supplier: value < 0, date: START, r, table: PARTY, value })
    }
    for (const [table, sign] of tradeSigns)
      for (const r of upTo(table, to)) {
        if (!r.party || (id && r.party !== id)) continue
        const supplier = table === BUY || table === PR || table === OUT
        const total = r.amount == null && r.lines ? invoice(r).total : cents(r.applied ?? r.amount)
        list.push({ party: r.party, supplier, date: date(r), r, table, value: sign * total })
      }
    for (const r of upTo(PMV, to))
      if (!id || r.party === id)
        list.push({
          party: r.party,
          supplier: r.side === 'credit',
          date: date(r),
          table: PMV,
          r,
          value: (r.side === 'debit' ? 1 : -1) * amount(r),
        })
    for (const r of upTo(CM, to).reverse())
      for (const leg of legs(r)) {
        if (!id || id === leg.party) list.push({ ...leg, date: date(r), table: CM, r })
      }
    return list
  }
  const entriesForParty = (id, to = END) => trades(to, id).sort(byDate)
  function party(id, through = END) {
    return id ? tl(sum(trades(through, id), (x) => x.value)) : 0
  }
  function open(table, r) {
    if (!r || (table !== SALE && table !== BUY)) return 0
    const paid =
      r.id && r.party
        ? sum(all(table === SALE ? IN : OUT), (p) =>
            p.invoice === r.id && p.party === r.party ? cents(p.applied ?? p.amount) : 0,
          )
        : 0
    return tl(Math.max(0, invoice(r).total - paid))
  }
  const stockSigns = new Map([
    [BUY, 1],
    [SR, 1],
    [MAKE, -1],
    [SALE, -1],
    [PR, -1],
    [LOSS, -1],
  ])
  function stockEntries(id, through = END) {
    if (!tracked(id) || through < START) return []
    const item = get(ITEM, id),
      list = [
        { table: ITEM, id, date: START, ref: item?.code, description: 'Açılış', qty: n(item?.opening) },
      ]
    for (const t of [...stockSigns.keys(), ...adjustments])
      for (const r of upTo(t, through)) {
        if (adjustments.includes(t) && r.status !== 'posted') continue
        const push = (q) =>
          list.push({
            table: t,
            id: r.id,
            date: date(r),
            ref: r.ref,
            description: r.description,
            qty: qty(q),
          })
        if (t === MAKE && r.item === id) push(r.qty)
        for (const l of r.lines || []) if (l.item === id) push(n(l.qty) * (stockSigns.get(t) || 1))
      }
    return list.sort(byDate)
  }
  function stock(id, through = END) {
    if (!tracked(id) || through < START) return 0
    let q = n(get(ITEM, id)?.opening)
    for (const [table, sign] of stockSigns)
      for (const r of upTo(table, through)) {
        if (table === MAKE && r.item === id) q += n(r.qty)
        for (const l of r.lines || []) if (l.item === id) q += sign * n(l.qty)
      }
    for (const t of adjustments)
      for (const r of upTo(t, through))
        if (r.status === 'posted') for (const l of r.lines) if (l.item === id) q += n(l.qty)
    return qty(q)
  }

  const K = 'Kasa',
    B = 'Bankalar',
    AR = 'Alıcılar',
    AP = 'Satıcılar',
    ST = 'Stoklar'
  const VATIN = 'İndirilecek KDV',
    VATOUT = 'Hesaplanan KDV',
    PRE = 'Peşin Ödenen Vergiler'
  const OE = 'Açılış Özkaynağı',
    CAPITAL = 'Sermaye',
    SUSP = 'Denkleştirme Farkları'
  const REV = 'Satış Gelirleri',
    RET = 'Satıştan İadeler',
    COGS = 'Satılan Malın Maliyeti'
  const DIFF = 'Stok Maliyet Farkları',
    WASTE = 'Stok Fireleri',
    SPEND = 'Mal ve Hizmet Alım Giderleri'
  const GAIN = 'Yatırım Satış Kârları',
    LOSSES = 'Yatırım Satış Zararları'
  const initial = new Map([
    [FIX, 'Maddi Duran Varlıklar'],
    [INT, 'Maddi Olmayan Duran Varlıklar'],
    [INV, 'Yatırımlar'],
    ['special-accounts', 'Özel Hesaplar'],
  ])
  const deductions = new Map([
    [DEP, ['Amortisman Giderleri', 'Birikmiş Amortismanlar']],
    [AM, ['İtfa Giderleri', 'Birikmiş İtfa Payları']],
    [CLAIM, ['Personel Masrafları', 'Personele Masraf Borçları']],
    [PAY, ['Ücret Giderleri', 'Ödenecek Ücretler']],
  ])
  const chart = {
    assets: [
      K,
      B,
      'Alınan Çek ve Senetler',
      AR,
      ST,
      VATIN,
      PRE,
      'Gelir Tahakkukları',
      initial.get(FIX),
      deductions.get(DEP)[1],
      initial.get(INT),
      deductions.get(AM)[1],
      initial.get(INV),
      initial.get('special-accounts'),
      SUSP,
    ],
    liabilities: [
      AP,
      'Verilen Çek ve Senetler',
      VATOUT,
      'Gider Tahakkukları',
      'Banka Kredileri',
      'Ödenecek Vergiler',
      deductions.get(PAY)[1],
      deductions.get(CLAIM)[1],
    ],
    equity: [CAPITAL, OE, 'Sermaye Yedekleri'],
    income: [REV, RET, 'Vade Farkı Gelirleri', 'Faiz Gelirleri', GAIN, 'Diğer Gelirler'],
    expenses: [
      COGS,
      SPEND,
      DIFF,
      WASTE,
      deductions.get(PAY)[0],
      deductions.get(CLAIM)[0],
      deductions.get(DEP)[0],
      deductions.get(AM)[0],
      'Kira Giderleri',
      'Genel Yönetim Giderleri',
      'Finansman Giderleri',
      LOSSES,
      'Diğer Giderler',
    ],
  }
  const classes = new Map(Object.entries(chart).flatMap(([k, a]) => a.map((v) => [v, k])))
  function category(a) {
    if (classes.has(a)) return classes.get(a)
    const v = a.toLocaleLowerCase('tr-TR')
    if (/^[12345]\d{2}\b/.test(v))
      return ['', '', '', 'liabilities', 'liabilities', 'equity'][+v[0]] || 'assets'
    if (/^7\d{2}\b|gider|masraf|maliyet|zarar|kayıp/.test(v)) return 'expenses'
    if (/^6\d{2}\b|gelir|hasılat|satış|k[âa]r/.test(v)) return 'income'
    if (/sermaye|öz ?kaynak|yedek/.test(v)) return 'equity'
    if (/borç|ödenecek|kredi|satıcı|yükümlülük/.test(v)) return 'liabilities'
    return 'assets'
  }
  const bankAccount = (id) => (get(BANK, id)?.type === 'Kasa' ? K : B)
  function accounts() {
    return [
      ...new Set([
        ...classes.keys(),
        ...all('chart-of-accounts')
          .map((x) => x.name)
          .filter(Boolean),
        ...all(J).flatMap((r) => (r.lines || []).map((l) => l.account).filter(Boolean)),
      ]),
    ]
  }

  // Perpetual weighted average: issue at current carrying cost, take the last
  // kuruş on full depletion. Negative stock uses last average (initially card cost).
  // Covering that shortage sends the price difference to a separate P&L account.
  function build(to) {
    const entries = [],
      movements = [],
      states = new Map()
    function move(id, d, q, acquisition, kind, sales = 0) {
      if (!tracked(id)) return 0
      const s = states.get(id) || { q: 0, v: 0, rate: n(get(ITEM, id)?.cost) * 100 }
      q = qty(q)
      const next = qty(s.q + q)
      const round = (x) => Math.sign(x) * Math.round(Math.abs(x) + 1e-8)
      let value = round(q * s.rate)
      if (!next) value = -s.v
      else if (acquisition != null && q > 0) {
        if (s.q >= 0) value = acquisition
        else if (next > 0) value = -s.v + round((acquisition * next) / q)
      }
      s.q = next
      s.v += value
      if (next > 0) s.rate = s.v / next
      states.set(id, s)
      movements.push({ id, date: d, q, value, kind, sales })
      return value
    }
    function post(table, r, d, pairs, details) {
      for (const [account, value, note] of pairs)
        if (value) {
          entries.push({
            date: d,
            table,
            id: r.id,
            ref: r.ref || r.code || '',
            description: note || details || r.description || r.name || '',
            account,
            debit: tl(Math.max(value, 0)),
            credit: tl(Math.max(-value, 0)),
          })
        }
    }
    const pair = (table, r, d, a, b, v) =>
      post(table, r, d, [
        [a, v],
        [b, -v],
      ])
    if (to < START) return { entries, movements }
    for (const r of all(BANK)) pair(BANK, r, START, bankAccount(r.id), OE, cents(r.opening))
    for (const r of all(PARTY)) pair(PARTY, r, START, n(r.opening) < 0 ? AP : AR, OE, cents(r.opening))
    for (const r of all(ITEM)) {
      if (!tracked(r.id)) continue
      const v = move(r.id, START, r.opening, cents(n(r.opening) * n(r.cost)), ITEM)
      pair(ITEM, r, START, ST, OE, v)
    }
    for (const [t, a] of initial) for (const r of upTo(t, to)) pair(t, r, date(r), a, OE, amount(r))
    // Named capital is an allocation of existing equity, not a second cash inflow.
    for (const r of upTo(CAP, to)) pair(CAP, r, date(r), OE, CAPITAL, amount(r))
    for (const [t, [a, b]] of deductions)
      for (const r of upTo(t, to)) pair(t, r, date(r), a, b, amount(r))
    for (const t of [IN, OUT])
      for (const r of upTo(t, to)) {
        const sign = t === IN ? 1 : -1,
          applied = cents(r.applied ?? r.amount),
          diff = (amount(r) - applied) * sign
        post(t, r, date(r), [
          [r.paperAccount || bankAccount(r.bank), sign * amount(r)],
          [
            r.party ? (t === IN ? AR : AP) : t === IN ? 'Diğer Gelirler' : 'Diğer Giderler',
            -sign * applied,
          ],
          [diff > 0 ? 'Kur Farkı Gelirleri' : 'Kur Farkı Giderleri', -diff],
        ])
      }
    for (const r of upTo(AMV, to))
      pair(
        AMV,
        r,
        date(r),
        bankAccount(r.bank),
        r.side === 'in' ? 'Diğer Gelirler' : 'Diğer Giderler',
        (r.side === 'in' ? 1 : -1) * amount(r),
      )
    for (const r of upTo(EXP, to))
      if (!r.source) pair(EXP, r, date(r), 'Masraf · ' + r.category, bankAccount(r.bank), amount(r))
    for (const r of upTo(PMV, to))
      pair(PMV, r, date(r), r.side === 'debit' ? AR : SUSP, r.side === 'debit' ? SUSP : AP, amount(r))
    // Receipts/payments settle the trade balance. Only actual clearing moves cash.
    for (const r of all('papers'))
      for (const e of r.events)
        if (e.status === 'paid' && e.bank && e.date <= to) {
          if (r.direction === 'in')
            pair('papers', r, e.date, bankAccount(e.bank), 'Alınan Çek ve Senetler', amount(r))
          else pair('papers', r, e.date, 'Verilen Çek ve Senetler', bankAccount(e.bank), amount(r))
        }
    for (const r of upTo(CM, to))
      post(
        CM,
        r,
        date(r),
        legs(r).map((l) => [
          l.supplier ? AP : AR,
          l.value,
          moveKind(r) + ' · ' + name(PARTY, l.party) + (r.description ? ' · ' + r.description : ''),
        ]),
      )
    for (const r of upTo(MOVE, to))
      pair(MOVE, r, date(r), bankAccount(r.toBank), bankAccount(r.bank), amount(r))
    for (const r of upTo(FEE, to)) pair(FEE, r, date(r), AR, 'Vade Farkı Gelirleri', amount(r))
    for (const r of upTo(WH, to)) pair(WH, r, date(r), PRE, AR, amount(r))
    for (const r of upTo(J, to)) {
      const pairs = []
      for (const l of r.lines || []) {
        const a = l.account || SUSP
        pairs.push([a, cents(l.debit), l.description], [a, -cents(l.credit), l.description])
      }
      pairs.push([SUSP, -sum(pairs, (x) => x[1])])
      post(J, r, date(r), pairs)
    }
    // With no intra-day timestamps use a stable order: purchases and sales
    // returns before production, then sales, supplier returns and write-offs.
    const docs = [...stockSigns.keys(), ...adjustments]
      .flatMap((t) =>
        upTo(t, to)
          .filter((r) => !adjustments.includes(t) || r.status === 'posted')
          .map((r) => ({ t, r, date: date(r) })),
      )
      .sort(byDate)
    for (const { t, r, date: d } of docs) {
      if (adjustments.includes(t)) {
        const value = sum(r.lines, (l) => move(l.item, d, n(l.qty), null, t))
        pair(t, r, d, ST, DIFF, value)
        continue
      }
      if (t === MAKE || t === LOSS) {
        const consumed = -sum(r.lines || [], (l) => move(l.item, d, -n(l.qty), null, t))
        if (t === LOSS) pair(t, r, d, WASTE, ST, consumed)
        else {
          const made = move(r.item, d, r.qty, consumed, t)
          post(t, r, d, [
            [ST, made],
            [ST, -consumed],
            [DIFF, consumed - made],
          ])
        }
        continue
      }
      const doc = invoice(r)
      if (t === SALE || t === SR) {
        const sign = t === SALE ? 1 : -1
        const cost = -sum(doc.lines, (x) => move(x.l.item, d, -sign * n(x.l.qty), null, t, sign * x.net))
        post(t, r, d, [
          [AR, sign * doc.total],
          [sign === 1 ? REV : RET, -sign * doc.net],
          [VATOUT, -sign * doc.tax],
          [COGS, cost],
          [ST, -cost],
        ])
      } else {
        const sign = t === BUY ? 1 : -1
        let stockValue = 0,
          spend = 0
        for (const { l, net } of doc.lines) {
          if (tracked(l.item) && n(l.qty))
            stockValue += move(l.item, d, sign * n(l.qty), sign > 0 ? net : null, t)
          else spend += sign * net
        }
        post(t, r, d, [
          [ST, stockValue],
          [SPEND, spend],
          [DIFF, sign * doc.net - stockValue - spend],
          [VATIN, sign * doc.tax],
          [AP, -sign * doc.total],
        ])
      }
    }
    return { entries: entries.sort(byDate), movements }
  }
  function ledger() {
    return build(END).entries
  }
  const delta = (l) => cents(l.debit) - cents(l.credit)
  const startOf = (from) => (from && from > START ? from : '0001-01-02')
  function statements(entries, from) {
    const groups = {
      assets: new Map(),
      liabilities: new Map(),
      equity: new Map(),
      income: new Map(),
      expenses: new Map(),
    }
    let retained = 0,
      profit = 0
    for (const l of entries) {
      const k = category(l.account),
        v = delta(l)
      if (k === 'income' || k === 'expenses') {
        if (l.date < from) {
          retained -= v
          continue
        }
        profit -= v
      }
      add(groups[k], l.account, k === 'assets' || k === 'expenses' ? v : -v)
    }
    add(groups.equity, 'Geçmiş Dönem Kârı / Zararı', retained)
    add(groups.equity, 'Dönem Kârı / Zararı', profit)
    const output = {}
    for (const [k, group] of Object.entries(groups)) {
      const order = chart[k]
      const rank = (a) => (order.includes(a) ? order.indexOf(a) : order.length)
      output[k] = [...group]
        .filter(([, v]) => v)
        .sort(([a], [b]) => rank(a) - rank(b))
        .map(([a, v]) => [a, tl(v)])
    }
    return { ...output, profit: tl(profit) }
  }
  function summary(from = '', to = END) {
    return statements(build(to || END).entries, startOf(from))
  }

  // Report constructors: column indices in numeric are always raw monetary values.
  function result(headers, data, numeric = [], totalLabel = 'Toplam', columns = numeric) {
    const out = { headers, rows: data, numeric }
    if (totalLabel && data.length)
      out.totals = headers.map((_, i) =>
        !i ? totalLabel : columns.includes(i) ? tl(sum(data, (row) => cents(row[i]))) : '',
      )
    return out
  }
  function groupsBy(list, fn) {
    const grouped = new Map()
    for (const x of list) {
      const k = fn(x)
      if (!grouped.has(k)) grouped.set(k, [])
      grouped.get(k).push(x)
    }
    return [...grouped]
  }
  const totalOf = (list) => tl(sum(list, (row) => cents(row[1])))
  function financial(key, from, to) {
    const entries = build(to).entries,
      s = statements(entries, from)
    const period = entries.filter((l) => l.date >= from)
    const lines = (section, list) => list.map(([account, v]) => [section, account, v])
    if (key === 'balance-sheet') {
      const A = totalOf(s.assets),
        L = totalOf(s.liabilities),
        E = totalOf(s.equity)
      return result(
        ['Grup', 'Hesap', 'Bakiye'],
        [
          ...lines('Varlıklar', s.assets),
          ['', 'Toplam varlıklar', A],
          ...lines('Yükümlülükler', s.liabilities),
          ['', 'Toplam yükümlülükler', L],
          ...lines('Özkaynaklar', s.equity),
          ['', 'Toplam özkaynaklar', E],
          ['', 'Toplam kaynaklar', tl(cents(L) + cents(E))],
        ],
        [2],
        null,
      )
    }
    if (key === 'profit-and-loss-statement') {
      return result(
        ['Grup', 'Hesap', 'Tutar'],
        [
          ...lines('Gelirler', s.income),
          ['', 'Toplam gelirler', totalOf(s.income)],
          ...lines('Giderler', s.expenses),
          ['', 'Toplam giderler', totalOf(s.expenses)],
          ['', 'Net dönem kârı / zararı', s.profit],
        ],
        [2],
        null,
      )
    }
    if (key === 'profit-and-loss-statement-actual-vs-budget') {
      // Forecasts have no account links: a positive amount is a net target,
      // negative is a planned loss. Compare by month without guessing categories.
      const list = period
        .filter((l) => ['expenses', 'income'].includes(category(l.account)))
        .map((l) => ({ date: l.date, actual: -delta(l), budget: 0 }))
      for (const r of upTo('forecasts', to))
        if (date(r) >= from) list.push({ date: r.date, actual: 0, budget: amount(r) })
      return result(
        ['Dönem', 'Gerçekleşen net kâr', 'Bütçelenen net kâr', 'Fark'],
        groupsBy(list.sort(byDate), (x) => x.date.slice(0, 7)).map(([m, a]) => {
          const actual = sum(a, (x) => x.actual),
            budget = sum(a, (x) => x.budget)
          return [m.slice(5) + '.' + m.slice(0, 4), tl(actual), tl(budget), tl(actual - budget)]
        }),
        [1, 2, 3],
      )
    }
    if (key === 'statement-of-changes-in-equity') {
      const data = groupsBy(
        entries.filter((l) => category(l.account) === 'equity'),
        (l) => l.account,
      ).map(([a, list]) => {
        const opening = -sum(list, (l) => (l.date < from ? delta(l) : 0))
        const change = -sum(list, (l) => (l.date >= from ? delta(l) : 0))
        return [a, tl(opening), tl(change), tl(opening + change)]
      })
      const retained = -sum(entries, (l) =>
        l.date < from && ['expenses', 'income'].includes(category(l.account)) ? delta(l) : 0,
      )
      data.push(['Birikmiş kâr / zarar', tl(retained), s.profit, tl(retained + cents(s.profit))])
      return result(['Özkaynak', 'Açılış', 'Net değişim', 'Kapanış'], data, [1, 2, 3])
    }
    if (key === 'general-ledger-transactions') {
      return result(
        ['Tarih', 'İşlem', 'Belge no', 'Hesap', 'Açıklama', 'Borç', 'Alacak'],
        period.map((l) => [
          showDate(l.date),
          single(l.table),
          l.ref,
          l.account,
          l.description,
          l.debit,
          l.credit,
        ]),
        [5, 6],
      )
    }
    const trial = key === 'trial-balance'
    const data = groupsBy(entries, (l) => l.account).map(([a, list]) => {
      const opening = sum(list, (l) => (l.date < from ? delta(l) : 0))
      const debit = sum(list, (l) => (l.date >= from ? cents(l.debit) : 0))
      const credit = sum(list, (l) => (l.date >= from ? cents(l.credit) : 0))
      const closing = opening + debit - credit
      const split = (v) => [tl(Math.max(v, 0)), tl(Math.max(-v, 0))]
      return trial
        ? [a, ...split(opening), tl(debit), tl(credit), ...split(closing)]
        : [a, tl(opening), tl(debit), tl(credit), tl(closing)]
    })
    return trial
      ? result(
          [
            'Hesap',
            'Açılış borç',
            'Açılış alacak',
            'Dönem borç',
            'Dönem alacak',
            'Bakiye borç',
            'Bakiye alacak',
          ],
          data,
          [1, 2, 3, 4, 5, 6],
        )
      : result(['Hesap', 'Açılış (B − A)', 'Borç', 'Alacak', 'Kapanış (B − A)'], data, [1, 2, 3, 4])
  }

  function cashReport(key, from, to) {
    const list = cash(to)
    // Manual GL entries do not identify a bank card. Keep these visible separately.
    for (const r of upTo(J, to))
      for (const l of r.lines || [])
        if ([B, K].includes(l.account))
          list.push({ bank: null, r, table: J, date: date(r), value: delta(l) })
    const flow = (a) => {
      const before = sum(a, (x) => (x.date < from ? x.value : 0))
      const plus = sum(a, (x) => (x.date >= from ? Math.max(x.value, 0) : 0))
      const minus = sum(a, (x) => (x.date >= from ? Math.max(-x.value, 0) : 0))
      return [before, plus, minus, before + plus - minus].map(tl)
    }
    if (key === 'bank-account-summary') {
      const data = groupsBy(list, (x) => x.bank).map(([id, a]) => [
        id ? name(BANK, id) : 'Dağıtılmamış yevmiye',
        id ? get(BANK, id)?.type || '—' : '—',
        ...flow(a),
      ])
      return result(['Hesap', 'Tür', 'Açılış', 'Giriş', 'Çıkış', 'Kapanış'], data, [2, 3, 4, 5])
    }
    const external = list.filter((x) => x.table !== MOVE)
    if (key === 'receipts-and-payments-summary') {
      const data = groupsBy(
        external.filter((x) => x.date >= from),
        (x) =>
          x.table === J ? 'Yevmiye kayıtları' : x.r.party ? name(PARTY, x.r.party) : 'Carisiz işlemler',
      ).map(([label, a]) => {
        const [, p, m, total] = flow(a)
        return [label, p, m, total]
      })
      return result(['Cari / işlem', 'Tahsilat', 'Ödeme', 'Net giriş'], data, [1, 2, 3])
    }
    const [opening, plus, minus, closing] = flow(external)
    return result(
      ['Nakit hareketi', 'Tutar'],
      [
        ['Dönem başı nakit', opening],
        ['Nakit girişleri', plus],
        ['Nakit çıkışları', -minus || 0],
        ['Net nakit değişimi', tl(cents(plus) - cents(minus))],
        ['Dönem sonu nakit', closing],
      ],
      [1],
      null,
    )
  }

  function customerReport(key, from, to, id) {
    const supplier = key.includes('supplier') || key === 'aged-payables'
    const kind = supplier ? 'Tedarikçi' : 'Müşteri',
      sign = supplier ? -1 : 1
    const side = supplier ? 'Alacak − borç' : 'Borç − alacak'
    const docs = supplier ? BUY : SALE,
      paid = supplier ? OUT : IN
    const grouped = groupsBy(
      trades(to, id)
        .filter((x) => x.supplier === supplier)
        .sort(byDate),
      (x) => x.party,
    )
    const aging = key.startsWith('aged-'),
      unpaid = key.endsWith('unpaid-invoices')
    const data = []
    const asOf = to === END ? today() : to
    const days = (d) =>
      d ? Math.max(0, Math.floor((Date.parse(asOf) - Date.parse(d)) / 86400000)) || 0 : 0
    for (const [pid, list] of grouped) {
      const who = name(PARTY, pid)
      if (aging || unpaid) {
        // These are point-in-time reports: older unsettled invoices remain open.
        const paidByInvoice = new Map(),
          buckets = [0, 0, 0, 0, 0]
        for (const x of list)
          if (x.table === paid && x.r.invoice)
            add(paidByInvoice, x.r.invoice, cents(x.r.applied ?? x.r.amount))
        for (const { r, table, value } of list)
          if (table === docs) {
            const settled = paidByInvoice.get(r.id) || 0
            const balance = sign * value - settled
            if (balance <= 0) continue
            const age = days(r.due || r.date)
            buckets[age === 0 ? 0 : age <= 30 ? 1 : age <= 60 ? 2 : age <= 90 ? 3 : 4] += balance
            if (unpaid)
              data.push([
                who,
                r.ref || '',
                showDate(r.date),
                showDate(r.due),
                String(age),
                tl(sign * value),
                tl(settled),
                tl(balance),
              ])
          }
        const total = sign * sum(list, (x) => x.value)
        const other = total - sum(buckets, (x) => x)
        if (aging && (total || other || buckets.some(Boolean)))
          data.push([who, ...buckets.map(tl), tl(other), tl(total)])
        continue
      }
      const opening = sum(list, (x) => (x.date < from ? x.value : 0))
      const current = list.filter((x) => x.date >= from)
      if (!current.length && !opening) continue
      if (key.endsWith('transactions')) {
        let v = sign * opening
        data.push([who, '—', 'Devir', '', '', 0, 0, tl(v)])
        for (const x of current) {
          v += sign * x.value
          data.push([
            who,
            showDate(x.date),
            x.table === CM ? moveKind(x.r) : single(x.table),
            x.r.ref || '',
            x.table === CM ? moveLine(x.r, pid) : x.r.description || '',
            tl(Math.max(x.value, 0)),
            tl(Math.max(-x.value, 0)),
            tl(v),
          ])
        }
      } else {
        const dr = sum(current, (x) => Math.max(0, x.value)),
          cr = sum(current, (x) => Math.max(0, -x.value))
        data.push([who, tl(sign * opening), tl(dr), tl(cr), tl(sign * (opening + dr - cr))])
      }
    }
    if (aging)
      return result(
        [
          kind,
          'Vadesi gelmemiş',
          '1–30 gün',
          '31–60 gün',
          '61–90 gün',
          '91 gün ve üzeri',
          'Diğer / mahsup',
          'Bakiye',
        ],
        data,
        [1, 2, 3, 4, 5, 6, 7],
      )
    if (unpaid)
      return result(
        [
          kind,
          'Fatura no',
          'Tarih',
          'Vade',
          'Geciken gün',
          'Tutar',
          supplier ? 'Ödenen' : 'Tahsil edilen',
          'Kalan',
        ],
        data,
        [5, 6, 7],
      )
    if (key.endsWith('transactions'))
      return result(
        [kind, 'Tarih', 'İşlem', 'Belge no', 'Açıklama', 'Borç', 'Alacak', side],
        data,
        [5, 6, 7],
        'Toplam',
        [5, 6],
      )
    return result([kind, 'Açılış', 'Borç', 'Alacak', 'Kapanış (' + side + ')'], data, [1, 2, 3, 4])
  }

  function salesReport(key, list) {
    const item = key.endsWith('item'),
      project = key.endsWith('custom-field')
    if (item) {
      const lines = list.flatMap((r) => invoice(r).lines)
      const data = groupsBy(lines, ({ l }) =>
        JSON.stringify([
          l.item || '',
          l.item ? '' : l.description || '',
          l.unit || get(ITEM, l.item)?.unit || '',
        ]),
      ).map(([, a]) => {
        const l = a[0].l,
          product = l.item && get(ITEM, l.item)
        const net = sum(a, (x) => x.net),
          tax = sum(a, (x) => x.tax)
        return [
          product?.code || '',
          product?.name || l.description || 'Stoksuz kalem',
          quantity(sum(a, (x) => n(x.l.qty))),
          l.unit || product?.unit || '',
          tl(net),
          tl(tax),
          tl(net + tax),
        ]
      })
      return result(['Kod', 'Kalem', 'Miktar', 'Birim', 'KDV hariç', 'KDV', 'Toplam'], data, [4, 5, 6])
    }
    const data = groupsBy(list, (r) => (project ? r.project : r.party) || '').map(([id, a]) => {
      const docs = a.map(invoice)
      return [
        name(project ? 'projects' : PARTY, id),
        String(a.length),
        tl(sum(docs, (x) => x.net)),
        tl(sum(docs, (x) => x.tax)),
        tl(sum(docs, (x) => x.total)),
      ]
    })
    return result(
      [project ? 'Proje' : 'Müşteri', 'Fatura sayısı', 'KDV hariç', 'KDV', 'Toplam'],
      data,
      [2, 3, 4],
    )
  }

  function inventoryReport(key, from, to) {
    const grouped = groupsBy(build(to).movements, (x) => x.id)
    const data = []
    for (const [id, list] of grouped) {
      const item = get(ITEM, id),
        prefix = [item?.code || '', name(ITEM, id)]
      const current = list.filter((x) => x.date >= from),
        before = list.filter((x) => x.date < from)
      const opening = sum(before, (x) => x.value),
        closing = sum(list, (x) => x.value)
      const q0 = qty(sum(before, (x) => x.q)),
        q1 = qty(sum(list, (x) => x.q))
      const unit = item?.unit || ''
      if (key === 'inventory-quantity-summary') {
        data.push([
          ...prefix,
          unit,
          ...[q0, sum(current, (x) => Math.max(x.q, 0)), sum(current, (x) => Math.max(-x.q, 0)), q1].map(
            qty,
          ),
        ])
      } else if (key === 'inventory-value-summary') {
        data.push([
          ...prefix,
          tl(opening),
          tl(sum(current, (x) => Math.max(x.value, 0))),
          tl(sum(current, (x) => Math.max(-x.value, 0))),
          tl(closing),
        ])
      } else if (key === 'inventory-profit-margin') {
        const sales = current.filter((x) => x.kind === SALE || x.kind === SR)
        if (!sales.length) continue
        const net = sum(sales, (x) => x.sales),
          cost = -sum(sales, (x) => x.value)
        data.push([
          ...prefix,
          quantity(-sum(sales, (x) => x.q)),
          unit,
          tl(net),
          tl(cost),
          tl(net - cost),
          net > 0 ? '%' + num(((net - cost) * 100) / net, 2) : '—',
        ])
      } else {
        const price = (v, q) => (q ? tl(cents(tl(v) / q)) : 0)
        data.push([
          ...prefix,
          unit,
          quantity(q0),
          price(opening, q0),
          tl(sum(current, (x) => x.value)),
          quantity(q1),
          tl(closing),
          price(closing, q1),
        ])
      }
    }
    if (key === 'inventory-quantity-summary')
      return result(
        ['Kod', 'Stok kartı', 'Birim', 'Açılış', 'Giriş', 'Çıkış', 'Kapanış'],
        data,
        [],
        null,
      )
    if (key === 'inventory-value-summary')
      return result(['Kod', 'Stok kartı', 'Açılış', 'Giriş', 'Çıkış', 'Kapanış'], data, [2, 3, 4, 5])
    if (key === 'inventory-profit-margin')
      return result(
        ['Kod', 'Stok kartı', 'Net miktar', 'Birim', 'Net satış', 'Maliyet', 'Brüt kâr', 'Kâr marjı'],
        data,
        [4, 5, 6],
      )
    return result(
      [
        'Kod',
        'Stok kartı',
        'Birim',
        'Açılış miktarı',
        'İlk ort. maliyet',
        'Net hareket',
        'Son miktar',
        'Son değer',
        'Son ort. maliyet',
      ],
      data,
      [4, 5, 7, 8],
      'Toplam',
      [5, 7],
    )
  }

  function assetReport(key, from, to) {
    const fixed = key.startsWith('fixed') || key.startsWith('depreciation')
    const t = fixed ? FIX : INT,
      expense = fixed ? DEP : AM,
      term = fixed ? 'amortisman' : 'itfa payı'
    const periodTerm = fixed ? 'Dönem amortismanı' : 'Dönem itfa payı'
    const worksheet = key.endsWith('worksheet')
    const list = upTo(expense, to)
    const data = upTo(t, to).map((r) => {
      const records = list.filter((x) => x.asset === r.id)
      const previous = sum(records, (x) => (date(x) < from ? amount(x) : 0))
      const current = sum(records, amount) - previous,
        cost = amount(r),
        closing = cost - previous - current
      if (worksheet)
        return [
          label(r),
          showDate(date(r)),
          tl(cost),
          tl(previous),
          tl(cost - previous),
          tl(current),
          tl(closing),
        ]
      return [
        label(r),
        tl((date(r) < from ? cost : 0) - previous),
        tl(date(r) >= from ? cost : 0),
        tl(current),
        tl(closing),
      ]
    })
    return worksheet
      ? result(
          ['Varlık', 'Edinim', 'Maliyet', 'Önceki ' + term, 'Kalan matrah', periodTerm, 'Net değer'],
          data,
          [2, 3, 4, 5, 6],
        )
      : result(
          ['Varlık', 'Açılış değeri', 'Eklenen', periodTerm, 'Net defter değeri'],
          data,
          [1, 2, 3, 4],
        )
  }

  function report(key, from = '', to = END, partyId = '', account = '') {
    from = startOf(from)
    to = to || END
    const period = (t) =>
      upTo(t, to)
        .filter((r) => date(r) >= from)
        .sort(byDate)
    const relevant = (t) => period(t).filter((r) => !partyId || r.party === partyId)
    if (/^(customer-|supplier-|aged-)/.test(key)) return customerReport(key, from, to, partyId)
    if (key.startsWith('sales-invoice-totals-by-')) return salesReport(key, relevant(SALE))
    if (key.startsWith('inventory-')) return inventoryReport(key, from, to)
    if (/^(fixed-asset-|intangible-asset-|depreciation-|amortization-)/.test(key))
      return assetReport(key, from, to)
    switch (key) {
      case 'profit-and-loss-statement':
      case 'profit-and-loss-statement-actual-vs-budget':
      case 'balance-sheet':
      case 'statement-of-changes-in-equity':
      case 'trial-balance':
      case 'general-ledger-summary':
      case 'general-ledger-transactions':
        return financial(key, from, to)
      case 'cash-flow-statement':
      case 'receipts-and-payments-summary':
      case 'bank-account-summary':
        return cashReport(key, from, to)
      case 'capital-accounts-summary':
        return result(
          ['Sermaye hesabı', 'Açılış', 'Net değişim', 'Kapanış'],
          upTo(CAP, to).map((r) => [
            label(r),
            date(r) < from ? tl(amount(r)) : 0,
            date(r) >= from ? tl(amount(r)) : 0,
            tl(amount(r)),
          ]),
          [1, 2, 3],
        )
      case 'billable-time-summary':
        return result(
          ['Cari', 'Süre (saat)', 'Kayıt sayısı', 'Tutar'],
          groupsBy(relevant(TIME), (r) => r.party).map(([id, a]) => [
            name(PARTY, id),
            quantity(sum(a, (r) => n(r.qty))),
            String(a.length),
            tl(sum(a, (r) => (r.amount == null ? cents(n(r.qty) * n(r.price)) : amount(r)))),
          ]),
          [3],
        )
      case 'employee-summary': {
        const pays = period(PAY),
          claims = period(CLAIM)
        return result(
          ['Çalışan', 'Bordro', 'Masraf', 'Toplam'],
          all('employees').map((r) => {
            const pay = sum(pays, (p) => (p.employee === r.id ? amount(p) : 0))
            const claim = sum(claims, (p) => (p.employee === r.id ? amount(p) : 0))
            return [label(r), tl(pay), tl(claim), tl(pay + claim)]
          }),
          [1, 2, 3],
        )
      }
      case 'expense-claims-summary':
      case 'payslip-summary': {
        const isPay = key === 'payslip-summary'
        return result(
          ['Çalışan', 'Kayıt sayısı', isPay ? 'Bordro toplamı' : 'Masraf toplamı'],
          groupsBy(period(isPay ? PAY : CLAIM), (r) => r.employee).map(([id, a]) => [
            name('employees', id),
            String(a.length),
            tl(sum(a, amount)),
          ]),
          [2],
        )
      }
      case 'payslip-totals-per-item-and-employee':
        return result(
          ['Çalışan', 'Bordro kalemi / açıklama', 'Tutar'],
          groupsBy(period(PAY), (r) => JSON.stringify([r.employee, r.description || 'Ücret'])).map(
            ([, a]) => [
              name('employees', a[0].employee),
              a[0].description || 'Ücret',
              tl(sum(a, amount)),
            ],
          ),
          [2],
        )
      case 'realized-investment-gains-summary': {
        // An investment card is not a disposal; only explicitly booked results count.
        const data = []
        for (const r of period(J))
          for (const l of r.lines || [])
            if (l.account === GAIN || l.account === LOSSES)
              data.push([
                showDate(r.date),
                r.ref || '',
                l.description || r.description || '',
                l.account,
                tl(-delta(l)),
              ])
        return result(['Tarih', 'Yevmiye no', 'Açıklama', 'Hesap', 'Net kâr / zarar'], data, [4])
      }
      case 'custom-reports': {
        const entries = build(to).entries.filter(
          (l) => l.date >= from && (!account || l.account === account),
        )
        return result(
          ['İşlem türü', 'Belge sayısı', 'Borç toplamı', 'Alacak toplamı'],
          groupsBy(entries, (l) => l.table).map(([t, a]) => [
            title(t),
            String(new Set(a.map((l) => l.id)).size),
            tl(sum(a, (l) => cents(l.debit))),
            tl(sum(a, (l) => cents(l.credit))),
          ]),
          [2, 3],
        )
      }
      default:
        return result(['Bilgi'], [['Bu rapor türü için hesaplama modeli tanımlanmamış.']], [], null)
    }
  }
  return {
    bank,
    party,
    stock,
    open,
    summary,
    report,
    ledger,
    accounts,
    quantity,
    entriesForParty,
    entriesForBank,
    legs,
    stockEntries,
  }
}
