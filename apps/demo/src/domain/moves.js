import { today, rnd, uid, norm } from './values'
const T = 'contact-moves',
  P = 'cariler'
const types = { offset: 'Mahsup', debit: 'Borç virmanı', credit: 'Alacak virmanı' }
const kind = (r) => types[r.balanceType]
const cents = (v) => Math.round(v * 100)
const dateValid = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  d > '0001-01-01' &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d
function validBackup(t) {
  const ids = new Set(t[P].map((x) => x.id)),
    refs = new Set()
  return t[T].every((r) => {
    if (
      !Object.hasOwn(types, r.balanceType) ||
      !ids.has(r.party) ||
      !ids.has(r.toParty) ||
      r.party === r.toParty ||
      !dateValid(r.date) ||
      typeof r.ref !== 'string' ||
      !norm(r.ref) ||
      refs.has(norm(r.ref)) ||
      !Number.isFinite(r.amount) ||
      r.amount <= 0 ||
      r.amount > 1e12 ||
      rnd(r.amount) !== r.amount
    )
      return false
    refs.add(norm(r.ref))
    return true
  })
}
function seed(t, date) {
  t[T] = [
    ['MH-', 'offset', 3, 13, 8400, 'Tedarikçiye doğrudan ödeme'],
    ['VR-', 'debit', 7, 8, 3250, 'Alacağın diğer cari hesaba devri'],
    ['VR-', 'credit', 16, 15, 6750, 'Tedarikçi bakiyesi devri'],
  ].map(([prefix, balanceType, a, b, amount, description], i) => ({
    id: uid(),
    ref: prefix + date.slice(0, 4) + '-' + String(i || 1).padStart(5, '0'),
    date,
    party: t.cariler[a].id,
    toParty: t.cariler[b].id,
    balanceType,
    amount,
    description,
    internalNote: '',
  }))
}

export { types, kind as moveKind, validBackup, seed }
export function createMoves({ get, rows, money }, Books, Fx) {
  const next = (type) => {
    const prefix = (type === 'offset' ? 'MH' : 'VR') + '-' + today().slice(0, 4) + '-'
    const n = Math.max(
      0,
      ...rows(T).map((r) =>
        r.ref.startsWith(prefix) && /^\d{1,8}$/.test(r.ref.slice(prefix.length))
          ? Number(r.ref.slice(prefix.length))
          : 0,
      ),
    )
    return prefix + String(n + 1).padStart(5, '0')
  }
  // Exclude the old legs on edit (including a changed date, side or party).
  function before(id, date, omit) {
    if (!id) return 0
    return Books.entriesForParty(id, date).reduce(
      (n, x) => n + (x.table === T && x.r.id === omit ? 0 : x.value),
      0,
    )
  }
  function available(r) {
    if (r.currency && r.currency !== 'TRY') {
      const amt = Fx.native(r.party, r.date, r.id) * r.rate
      const other = Fx.native(r.toParty, r.date, r.id) * r.targetRate
      return Math.max(
        0,
        cents(
          r.balanceType === 'offset' ? Math.min(amt, -other) : r.balanceType === 'debit' ? amt : -amt,
        ),
      )
    }
    const a = before(r.party, r.date, r.id),
      b = before(r.toParty, r.date, r.id)
    return Math.max(0, r.balanceType === 'offset' ? Math.min(a, -b) : r.balanceType === 'debit' ? a : -a)
  }
  function validateMove(r, all) {
    if (!dateValid(r.date) || !r.ref.trim() || r.ref.length > 64)
      return 'Tarih ve referansı kontrol edin.'
    if (!get(P, r.party) || !get(P, r.toParty)) return 'İki cari seçin.'
    if (r.party === r.toParty) return 'İki farklı cari seçin.'
    if (
      !Object.hasOwn(types, r.balanceType) ||
      !Number.isFinite(r.amount) ||
      r.amount <= 0 ||
      r.amount > 1e12 ||
      rnd(r.amount) !== r.amount
    )
      return 'Geçerli bir tutar girin.'
    if (!(r.rate > 0 && r.targetRate > 0 && r.targetAmount > 0))
      return 'Kurları ve döviz karşılıklarını kontrol edin.'
    const limit = available(r)
    if (r.balanceType !== 'offset' && cents(r.amount) > limit)
      return limit
        ? 'Kaynak bakiyeyi aşamazsınız. Kullanılabilir tutar: ' + money(limit / 100)
        : 'Kaynak carinin bu yönde bakiyesi yok. Bakiye türünü kontrol edin.'
    const dup = all.find(
      (x) =>
        r.date === x.date &&
        r.party === x.party &&
        r.toParty === x.toParty &&
        x.amount === r.amount &&
        r.balanceType === x.balanceType,
    )
    if (dup) return 'Aynı tarih, tür, cariler ve tutarla bir kayıt var: ' + dup.ref
  }
  return { next, before, available, validateMove }
}
