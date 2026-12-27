import { norm, rnd, uid } from './values'
const T = 'timber',
  names = {
    stock: 'Depo Kalanı',
    forests: 'Orman İşletmeleri',
    purchases: 'OGM Tomruk Alımları',
    receipts: 'Gelen Tomruk',
    external: 'OGM Harici Gelen',
    drivers: 'Şoförler',
    sellers: 'Satıcılar',
  }
const kinds = {
  forests: 'Orman İşletmesi',
  purchases: 'OGM Tomruk Alımı',
  receipts: 'Gelen Tomruk',
  external: 'OGM Harici Giriş',
}
const vol = (n) => n.toLocaleString('tr-TR', { minimumFractionDigits: 3 }),
  scale = (n) => Math.round(n * 1000),
  value = (l) => rnd(l.price * l.qty)
const present = (s) => typeof s === 'string' && s.trim().length > 0
const decimal = (n, p = 3) => Number.isFinite(n) && n > 0 && n <= 1e8 && Number(n.toFixed(p)) === n
const byKind = (a, k) => a.filter((r) => r.kind === k)
const clean = (s) => norm(s).replace(/\s+/g, ' ')
const dateOK = (s) =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s
function balances(a, skip = '') {
  const lots = new Map()
  for (const doc of byKind(a, 'purchases'))
    for (const line of doc.lines) lots.set(line.id, { doc, line, left: scale(line.qty), arrivals: [] })
  for (const r of byKind(a, 'receipts'))
    if (r.id !== skip)
      for (const l of r.lines) {
        const lot = lots.get(l.source)
        if (lot) {
          lot.left -= scale(l.qty)
          lot.arrivals.push(r)
        }
      }
  return lots
}
function problem(a) {
  const ids = new Set(),
    refs = new Set(),
    forests = new Set(),
    keys = new Set()
  for (const r of a) {
    if (
      !r ||
      !Object.hasOwn(kinds, r.kind) ||
      !present(r.id) ||
      !present(r.ref) ||
      !present(r.name) ||
      typeof r.description !== 'string' ||
      !dateOK(r.date)
    )
      return 'Tarih, ad ve referans bilgilerini kontrol edin.'
    if (ids.has(r.id) || refs.has(clean(r.ref))) return 'Bu referans zaten kullanılıyor.'
    ids.add(r.id)
    refs.add(clean(r.ref))
    if (r.kind === 'forests') {
      if (forests.has(clean(r.name))) return 'Aynı orman işletmesi zaten var.'
      forests.add(clean(r.name))
      continue
    }
    if (!Array.isArray(r.lines) || !r.lines.length) return 'En az bir satır ekleyin.'
    if (r.kind !== 'purchases' && (!present(r.driver) || typeof r.plate !== 'string'))
      return 'Şoför bilgisi gerekli.'
    if (r.kind === 'external' && !present(r.seller)) return 'Satıcı bilgisi gerekli.'
    const selected = new Set()
    for (const l of r.lines) {
      if (!l || !present(l.id) || ids.has(l.id) || !decimal(l.qty))
        return 'Miktarı pozitif ve en fazla üç ondalık basamakla girin.'
      ids.add(l.id)
      if (r.kind === 'receipts') {
        if (!present(l.source) || selected.has(l.source))
          return 'Her parti satırını yalnız bir kez seçin.'
        selected.add(l.source)
        continue
      }
      if (
        !present(l.species) ||
        !decimal(l.length) ||
        !decimal(l.price, 2) ||
        !Number.isSafeInteger(Math.round(value(l) * 100))
      )
        return 'Tür, boy ve birim fiyatı kontrol edin. Fiyat en fazla iki ondalık basamak içerebilir.'
      if (r.kind === 'purchases') {
        if (!present(l.lot)) return 'Parti numarası gerekli.'
        const key = JSON.stringify([
          r.forest,
          r.date.slice(0, 4),
          clean(l.lot),
          clean(l.species),
          l.length,
        ])
        if (keys.has(key)) return 'Bu işletme ve yılda aynı parti, tür ve boy kayıtlı.'
        keys.add(key)
      }
    }
  }
  const sources = new Set(byKind(a, 'forests').map((r) => r.id))
  if (byKind(a, 'purchases').some((r) => !sources.has(r.forest)))
    return 'Alıma bağlı orman işletmesi silinemez. Geçerli bir işletme seçin.'
  const lots = balances(a)
  for (const r of byKind(a, 'receipts'))
    for (const l of r.lines) {
      const lot = lots.get(l.source)
      if (!lot) return 'Geliş kaydına bağlı alım veya parti silinemez.'
      if (r.date < lot.doc.date) return 'Geliş tarihi alım tarihinden önce olamaz.'
      if (lot.left < 0)
        return 'Parti ' + lot.line.lot + ' için kalan miktar ' + vol(-lot.left / 1000) + ' m³ aşıldı.'
    }
}
function valid(t) {
  try {
    return Array.isArray(t.timber) && !problem(t.timber)
  } catch {
    return false
  }
}
function seed(t, now) {
  if (t[T]?.length) return
  const day = (n) => new Date(Date.parse(now) - 86400000 * n).toISOString().slice(0, 10)
  const base = (kind, ref, n, name) => ({ kind, id: uid(), ref, date: day(n), name, description: '' })
  const line = (lot, species, length, qty, price) => ({ id: uid(), lot, species, length, qty, price })
  const f1 = base('forests', 'Oİ-01', 32, 'Gökdere Orman İşletmesi'),
    f2 = base('forests', 'Oİ-02', 31, 'Dumanlı Orman İşletmesi')
  const p1 = {
    ...base('purchases', 'OGM-101', 17, 'Gökdere · 408, 411'),
    forest: f1.id,
    lines: [line('408', 'Sarıçam', 4, 48.735, 5200), line('411', 'Köknar', 3, 21.26, 4750)],
  }
  const p2 = {
    ...base('purchases', 'OGM-102', 9, 'Dumanlı · 173'),
    forest: f2.id,
    lines: [line('173', 'Karaçam', 5, 52.4, 5550)],
  }
  const entry = (i, n, driver, plate, l, qty) => ({
    ...base('receipts', 'GT-' + i, n, driver),
    driver,
    plate,
    lines: [{ id: uid(), source: l.id, qty }],
  })
  const ext = {
    ...base('external', 'HG-101', 2, 'Pınarlı Odun Ticaret'),
    seller: 'Pınarlı Odun Ticaret',
    driver: 'Cem Kurt',
    plate: '14 DEM 03',
    lines: [line('', 'Kayın', 3, 18.42, 5900)],
  }
  t[T] = [
    ext,
    entry(103, 4, 'Cem Kurt', '14 DEM 03', p2.lines[0], 23.5),
    entry(102, 7, 'Efe Alp', '37 DEM 01', p1.lines[1], 21.26),
    entry(101, 12, 'Efe Alp', '37 DEM 01', p1.lines[0], 24.12),
    p2,
    p1,
    f2,
    f1,
  ]
}

export { names, kinds, balances, problem, valid, seed }
/** @param {import("./types").Row | null} [only] */
export function timberData(recordsIn, fmt, k, only = null) {
  const list = () => recordsIn,
    forest = (r) => recordsIn.find((x) => x.id === r.forest)?.name
  const records = list()
      .slice()
      .sort((x, y) => y.date.localeCompare(x.date)),
    lots = balances(records)
  const results = [],
    show = (r) => !only || r.id === only.id
  // Decimal columns: 3 = volume/length, 2 = currency, 0 = count. Negative means no total.
  if (k === 'stock' || k === 'purchases' || k === 'forests') {
    const heading = [
      'İşletme',
      'Tarih',
      'Alım',
      'Parti no',
      'Tür',
      ['Boy (m)', -3],
      ['Alım m³', 3],
      ['Gelen m³', 3],
      ['Kalan m³', 3],
      ['₺ / m³', -2],
      ['Tutar', 2],
    ]
    if (k === 'forests' && !only) {
      for (const f of byKind(records, k)) {
        const items = [...lots.values()].filter((x) => x.doc.forest === f.id),
          total = items.reduce((s, x) => s + scale(x.line.qty), 0),
          left = items.reduce((s, x) => s + x.left, 0)
        results.push([
          f,
          [f.ref, f.name, f.description, items.length, total / 1000, (total - left) / 1000, left / 1000],
        ])
      }
      return [['Kod', 'Orman işletmesi', 'Açıklama', ['Satır', 0], ...heading.slice(6, 9)], results]
    }
    for (const { doc: r, line: l, left } of lots.values())
      if (k === 'forests' ? r.forest === only.id : show(r)) {
        const vals = [
          forest(r),
          fmt(r.date),
          r.ref,
          l.lot,
          l.species,
          l.length,
          l.qty,
          (scale(l.qty) - left) / 1000,
          left / 1000,
          l.price,
          value(l),
        ]
        results.push([r, k === 'stock' ? vals.slice(0, 9) : vals])
      }
    return [k === 'stock' ? heading.slice(0, 9) : heading, results]
  }
  if (k === 'drivers' || k === 'sellers') {
    const drivers = k === 'drivers',
      groups = new Map()
    for (const r of records)
      if (r.kind === 'external' || (r.kind === 'receipts' && drivers)) {
        const name = drivers ? r.driver : r.seller,
          key = clean(name),
          g = groups.get(key) || [name, 0, 0, 0, 0, 0, fmt(r.date)]
        g[1]++
        for (const l of r.lines) {
          const n = scale(l.qty)
          if (r.kind === 'external') {
            g[3] += n
            g[5] += Math.round(100 * value(l))
          } else g[2] += n
          g[4] += n
        }
        groups.set(key, g)
      }
    for (const [name, count, ogm, ext, total, amount, date] of groups.values())
      results.push([
        null,
        drivers
          ? [name, date, count, ogm / 1000, ext / 1000, total / 1000]
          : [name, date, count, ext / 1000, amount / 100],
      ])
    return [
      [
        drivers ? 'Şoför' : 'Satıcı',
        'Son geliş',
        ['Sefer', 0],
        ...(drivers
          ? [
              ['OGM m³', 3],
              ['OGM harici m³', 3],
              ['Toplam m³', 3],
            ]
          : [
              ['Gelen m³', 3],
              ['Tutar', 2],
            ]),
      ],
      results,
    ]
  }
  const ogm = k === 'receipts'
  for (const r of byKind(records, k).filter(show))
    for (const l of r.lines) {
      const origin = ogm ? lots.get(l.source) : null,
        spec = ogm ? origin.line : l
      results.push([
        r,
        [
          fmt(r.date),
          r.ref,
          ogm ? forest(origin.doc) : r.seller,
          ...(ogm ? [origin.doc.ref, spec.lot] : []),
          r.driver,
          r.plate,
          spec.species,
          spec.length,
          l.qty,
          spec.price,
          rnd(l.qty * spec.price),
        ],
      ])
    }
  return [
    [
      'Tarih',
      'Referans',
      ogm ? 'İşletme' : 'Satıcı',
      ...(ogm ? ['Alım', 'Parti no'] : []),
      'Şoför',
      'Plaka',
      'Tür',
      ['Boy (m)', -3],
      ['Gelen m³', 3],
      ['₺ / m³', -2],
      ['Tutar', 2],
    ],
    results,
  ]
}
