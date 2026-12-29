import { norm, rnd, uid, today } from './values'
import { accountTable, invoices, master, tableKeys, pathFor } from './navigation'
const P = 'cariler',
  I = 'inventory-items',
  ret = { 'credit-notes': 'sales-invoices', 'debit-notes': 'purchase-invoices' }
const isQuote = (t) => t.endsWith('-quotes')
function seed(t) {
  t.cariler.forEach((c, i) =>
    Object.assign(c, {
      currency: 'TRY',
      group: i < 9 ? 'Yapı' : 'Tedarikçi',
      alias: c.name.split(' ')[0],
    }),
  )
  for (const [name, currency, n] of [
    ['Mavi Liman Ticaret', 'USD', 1200],
    ['Kavak Yapı', 'EUR', -800],
  ]) {
    const openingRate = currency === 'USD' ? 40 : 45
    t.cariler.push({
      id: uid(),
      name,
      currency,
      foreignOpening: n,
      group: 'Yurt dışı',
      code: 'CR-FX-' + currency,
      openingRate,
      opening: n * openingRate,
    })
  }
  t[I].forEach((r) => {
    r.kind = 'product'
    r.active = 'yes'
    r.group = r.code.split('-')[0]
  })
  t[I].push({
    id: uid(),
    name: 'Özel ebat kesim hizmeti',
    kind: 'service',
    code: 'HZ-001',
    group: 'Hizmet',
    active: 'yes',
    unit: 'saat',
    price: 850,
    cost: 0,
    tax: 20,
    opening: 0,
  })
  for (const k of Object.keys(ret))
    for (const r of t[k]) {
      const orig = t[ret[k]].find((x) => x.id === r.source)
      if (orig) r.lines.forEach((l) => (l.sourceLine = orig.lines.findIndex((x) => x.item === l.item)))
    }
  const q = t['sales-quotes'].find((x) => !t['sales-orders'].some((o) => o.source === x.id))
  if (q)
    Object.assign(q, {
      documentTitle: 'Proforma',
      quoteState: 'Gönderildi',
      paymentTerms: 'Teslimde ödeme',
      deliveryTerms: 'Depodan teslim',
      showBanks: true,
    })
}

export { seed, isQuote }
export function createRecords({ company, rows, get, fmt }, moves, Books) {
  function validate(t, r) {
    const all = rows(t).filter((a) => a.id !== r.id)
    if (t === 'papers' || r.paperIds || get(t, r.id)?.paperIds)
      return 'Bu kaydı Çek ve Senetler ekranından yönetin.'
    if (r.ref && all.some((a) => norm(a.ref) === norm(r.ref)))
      return 'Bu referans numarası zaten kullanılıyor.'
    if (r.code && all.some((a) => norm(a.code) === norm(r.code))) return 'Bu kod zaten kullanılıyor.'
    if (t === 'cariler' && all.some((a) => norm(a.name) === norm(r.name) && (!a.code || !r.code)))
      return 'Aynı isimde bir cari zaten var.'
    if (
      company.settings.lock &&
      !master.includes(t) &&
      tableKeys.includes(t) &&
      [r.date, get(t, r.id)?.date].some((d) => d && d <= company.settings.lock)
    )
      return 'Kapanış tarihine kadar olan işlemler kilitli.'
    const extra = guard(t, r)
    if (extra) return extra
    if (t === 'contact-moves') return moves.validateMove(r, all)
    if (invoices.includes(t) && r.id) {
      const linked = rows(t === 'sales-invoices' ? 'receipts' : 'payments').filter(
        (x) => x.invoice === r.id,
      )
      if (
        linked.some((x) => x.party !== r.party) ||
        rnd(linked.reduce((n, x) => n + (x.applied ?? x.amount), 0)) > r.amount
      )
        return 'Bağlı ödeme veya tahsilat ile uyumsuz değişiklik.'
    }
    if (['receipts', 'payments'].includes(t) && r.invoice) {
      const inv = get(t === 'receipts' ? 'sales-invoices' : 'purchase-invoices', r.invoice)
      if (
        !inv ||
        r.party !== inv.party ||
        rnd(
          all.filter((a) => a.invoice === r.invoice).reduce((n, a) => n + (a.applied ?? a.amount), 0) +
            (r.applied ?? r.amount),
        ) > inv.amount
      )
        return 'Cari veya tutar faturanın açık bakiyesiyle uyumlu değil.'
    }
  }
  function references(t, id) {
    const map = {
      vehicles: ['vehicle'],
      cariler: ['party', 'toParty'],
      'inventory-items': ['item'],
      'bank-and-cash-accounts': ['bank', 'toBank'],
      projects: ['project'],
      employees: ['employee'],
      'fixed-assets': ['asset'],
      'intangible-assets': ['asset'],
      'sales-invoices': ['invoice'],
      'purchase-invoices': ['invoice'],
    }
    const links = map[t] || []
    return tableKeys.flatMap((k) =>
      rows(k)
        .filter(
          (x) =>
            !(k === t && x.id === id) &&
            ((k === 'papers' &&
              x.events.some(
                (e) =>
                  (e.link === id && ['receipts', 'payments'].includes(t)) ||
                  (e.bank === id && t === 'bank-and-cash-accounts') ||
                  (e.party === id && t === 'cariler'),
              )) ||
              (x.source === id && x.sourceTable === t) ||
              links.some((a) => x[a] === id || x.lines?.some((l) => l[a] === id))),
        )
        .map((x) => [k, x]),
    )
  }
  function guard(t, r) {
    const old = get(t, r.id)
    if (t === P && r.taxNumber && rows(t).some((x) => x.id !== r.id && x.taxNumber === r.taxNumber))
      return 'Bu vergi numarası başka bir caride kullanılıyor.'
    if (
      (t === P || t === accountTable) &&
      old &&
      (r.currency || 'TRY') !== (old.currency || 'TRY') &&
      references(t, r.id).length
    )
      return t === P
        ? 'Hareketi bulunan carinin para birimi değiştirilemez.'
        : 'Hareketi bulunan hesabın para birimi değiştirilemez.'
    if (
      t === I &&
      old &&
      (r.kind || 'product') !== (old.kind || 'product') &&
      references(t, r.id).length
    )
      return 'Hareketi bulunan ürünün türü değiştirilemez.'
    if (
      old &&
      ['payments', 'account-movements'].includes(t) &&
      rows('expenses').some((x) => x.sourceTable === t && x.source === old.id)
    )
      return 'Bu hareket masraf olarak sınıflandırılmış. Önce masraf bağlantısını kaldırın.'
    if (old && invoices.includes(t)) {
      const linked = rows(t === invoices[0] ? 'credit-notes' : 'debit-notes').some(
        (x) => x.source === r.id,
      )
      if (
        linked &&
        (old.party !== r.party ||
          old.date !== r.date ||
          JSON.stringify(old.lines.map(lineKey)) !== JSON.stringify(r.lines.map(lineKey)) ||
          (old.rate !== r.rate && (old.rate || 1) !== (r.rate || 1)))
      )
        return 'Bağlı iade nedeniyle fatura satırları, tarih, kur ve cari değiştirilemez.'
      if (
        (old.rate || 1) !== (r.rate || 1) &&
        rows(t === invoices[0] ? 'receipts' : 'payments').some((x) => x.invoice === old.id)
      )
        return 'Bağlı işlemler nedeniyle kur değiştirilemez.'
    }
    if (ret[t] && r.source && r.sourceTable === ret[t]) {
      const orig = get(ret[t], r.source)
      if (!orig || orig.party !== r.party || r.date < orig.date)
        return 'Kaynak fatura, cari ve iade tarihini kontrol edin.'
      const left = remaining(t, orig, r.id)
      for (const l of r.lines) {
        const i = l.sourceLine
        if (
          !orig.lines[i] ||
          orig.lines[i].item !== l.item ||
          orig.lines[i].unit !== l.unit ||
          Number(orig.lines[i].price) !== l.price ||
          Number(orig.lines[i].discount || 0) !== l.discount ||
          Number(orig.lines[i].tax || 0) !== l.tax
        )
          return 'İade satırları kaynak fatura ile aynı olmalı.'
        left[i] -= l.qty
        if (left[i] < -0.0000001) return 'İade miktarı kalan miktarı aşıyor.'
      }
    }
  }
  const lineKey = (l) => [l.item, l.qty, l.price, l.unit, l.discount || 0, l.tax || 0]
  function remaining(t, orig, omit) {
    const left = orig.lines.map((l) => l.qty)
    for (const doc of rows(t))
      if (doc.id !== omit && doc.source === orig.id)
        for (const l of doc.lines) {
          const i = l.sourceLine ?? orig.lines.findIndex((q) => q.item === l.item)
          if (i >= 0) left[i] = +(left[i] - l.qty).toFixed(6)
        }
    return left
  }
  function pricing(t, party, item, omit) {
    const buy = t.startsWith('purchase') || t === 'debit-notes',
      k = buy ? 'purchase' : 'sales',
      product = get(I, item)
    const options = []
    for (const suffix of ['invoices', 'quotes']) {
      const key = k + '-' + suffix,
        doc = rows(key)
          .filter((x) => x.id !== omit && x.party === party && x.lines?.some((l) => l.item === item))
          .sort((a, b) => b.date.localeCompare(a.date))[0]
      if (!doc) continue
      const l = doc.lines.find((l) => l.item === item)
      options.push({
        title:
          (suffix === 'quotes' ? 'Son teklif' : buy ? 'Son alış' : 'Son satış') + ' · ' + fmt(doc.date),
        price: l.price,
        currency: doc.currency || 'TRY',
        rate: doc.rate || 1,
        url: pathFor(key, doc.id),
        ref: doc.ref,
      })
    }
    if (product)
      options.push({
        title: 'Kart fiyatı',
        currency: 'TRY',
        rate: 1,
        price: (buy ? product.cost : product.price) || 0,
      })
    return options
  }
  function state(t, x) {
    if (isQuote(t) && x.quoteState) return x.quoteState
    if (invoices.includes(t)) {
      const o = Books.open(t, x)
      if (o <= 0) return 'Kapandı'
      if (x.due && x.due < today()) return 'Vadesi geçti'
      return o < x.amount ? 'Kısmi' : 'Açık'
    }
    if (t === 'bank-reconciliations')
      return rnd(Books.bank(x.bank, x.date) - x.amount) === 0 ? 'Mutabık' : 'Fark var'
    if (['sales-quotes', 'purchase-quotes', 'sales-orders', 'purchase-orders'].includes(t)) {
      if (rows(t.split('-')[0] + '-invoices').some((v) => v.source === x.id)) return 'Faturalandı'
      if (rows(t.split('-')[0] + '-orders').some((v) => v.source === x.id)) return 'Siparişte'
      return x.status || 'Açık'
    }
    return x.status || 'Kaydedildi'
  }

  return { validate, references, remaining, pricing, state }
}
