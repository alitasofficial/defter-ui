import { norm, uid } from './values'
const C = 'stock-counts',
  A = 'stock-adjustments',
  P = 'inventory-items'
const statuses = { draft: 'Taslak', posted: 'İşlendi', cancelled: 'İptal edildi' }
const products = (t) => t[P].filter((p) => p.kind !== 'service')
const q = (x) => +Number(x).toFixed(8)
const dateOK = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  d > '0001-01-01' &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d
const numberOK = (n) => Number.isFinite(n) && Math.abs(n) <= 1e12 && n === q(n)
function valid(t) {
  if (!Array.isArray(t?.[P])) return false
  const ids = new Set(products(t).map((p) => p.id))
  return [C, A].every((k) => {
    const refs = new Set(),
      used = new Set(),
      posted = new Set()
    return (
      Array.isArray(t[k]) &&
      t[k].every((r) => {
        if (
          !r ||
          !r.id ||
          used.has(r.id) ||
          !dateOK(r.date) ||
          typeof r.ref !== 'string' ||
          !norm(r.ref) ||
          refs.has(norm(r.ref)) ||
          typeof r.description !== 'string' ||
          !Array.isArray(r.lines) ||
          !r.lines.length ||
          !(k === C ? Object.hasOwn(statuses, r.status) : r.status === 'posted')
        )
          return false
        used.add(r.id)
        refs.add(norm(r.ref))
        const seen = new Set()
        return r.lines.every((l) => {
          if (!l || !ids.has(l.item) || seen.has(l.item) || !numberOK(l.qty)) return false
          seen.add(l.item)
          if (k === A) return l.qty !== 0 && numberOK(l.system)
          const key = r.date + '/' + l.item
          if (r.status === 'posted') {
            if (posted.has(key)) return false
            posted.add(key)
          }
          return (
            numberOK(l.system) &&
            numberOK(l.counted) &&
            l.counted >= 0 &&
            q(l.counted - l.system) === l.qty
          )
        })
      })
    )
  })
}
function seed(t, now) {
  t[C] ??= []
  t[A] ??= []
  const p = products(t)[0]
  if (!p || t[C].length || t[A].length) return
  // A matched pair at opening cost leaves the net stock unchanged.
  const start = [
    now,
    ...Object.values(t)
      .flat()
      .map((x) => x.date)
      .filter(dateOK),
  ].sort()[0]
  const date = new Date(Date.parse(start) - 86400000).toISOString().slice(0, 10),
    y = date.slice(0, 4)
  const item = p.id,
    system = +p.opening || 0,
    counted = Math.max(0, system - 1)
  t[C].push({
    id: uid(),
    ref: 'SY-' + y + '-00001',
    date,
    status: 'draft',
    description: 'Depo sayımı · örnek',
    lines: [{ item, system, counted, qty: q(counted - system) }],
  })
  for (const n of [1, -1])
    t[A].push({
      id: uid(),
      ref: 'SDZ-' + y + (n > 0 ? '-00001' : '-00002'),
      date,
      status: 'posted',
      description: n > 0 ? 'Fazla giriş · örnek' : 'Fazla girişin düzeltilmesi · örnek',
      lines: [{ item, system: system + (n < 0 ? 1 : 0), qty: n }],
    })
}

export { valid, statuses, seed, q }
