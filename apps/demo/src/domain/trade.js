import { norm, rnd, uid } from './values'
const V = 'vehicles',
  S = 'shipments',
  E = 'expenses',
  P = 'party-movements',
  A = 'account-movements'
const B = 'bank-and-cash-accounts',
  C = 'cariler',
  SALE = 'sales-invoices',
  BUY = 'purchase-invoices',
  PAY = 'payments'
const categories = ['Malzeme', 'Bakım', 'Elektrik', 'Su', 'Nakliye', 'Maaş', 'İş güvenliği', 'Diğer'],
  departments = ['Hızar', 'Seren', 'Bileme', 'Genel']
const statuses = ['Ödenmedi', 'Ödendi'],
  responsibilities = ['Biz', 'Karşı taraf']
const sides = {
  [P]: [
    ['debit', 'Borç'],
    ['credit', 'Alacak'],
  ],
  [A]: [
    ['in', 'Giriş'],
    ['out', 'Çıkış'],
  ],
}
const notes = {
  [S]: 'Ödeme durumu yalnızca sevkiyat takibi içindir. Hesap ve cari bakiyeleri değişmez.',
  [E]: 'Yeni masraf seçilen hesaptan düşer. Daha önce kaydedilen bir çıkışı sınıflandırmak için kaynak seçin.',
  [A]: 'Yalnızca seçilen kasa veya bankanın bakiyesi değişir.',
  [P]: 'Borç alacağımızı, alacak borcumuzu artırır. Kasa ve banka bakiyeleri değişmez.',
}
const sourceOK = (t, r) =>
  r && r.bank && r.amount > 0 && ((t === PAY && !r.paperIds) || (t === A && r.side === 'out'))
const mirror = (sourceTable, x) => ({
  sourceTable,
  source: x.id,
  bank: x.bank,
  amount: x.amount,
  date: x.date,
})
function seed(t, date) {
  const ref = (s, i) => s + '-' + date.slice(0, 4) + '-' + String(i + 1).padStart(5, '0')
  t[V] = ['Kamyon', 'Kamyonet'].map((name, i) => ({
    id: uid(),
    code: '00 DM 00' + (i + 1),
    name,
    driver: '',
    phone: '',
    description: 'Demo aracı',
  }))
  t[S] = [SALE, BUY].map((k, i) => ({
    id: uid(),
    ref: ref('SVK', i),
    date,
    invoice: t[k][0].id,
    vehicle: t[V][i].id,
    paymentStatus: statuses[i],
    paymentResponsibility: responsibilities[i],
    freight: [3200, 1750][i],
    description: i ? 'Depoya teslim' : 'Müşteriye teslim',
  }))
  // Opposite corrections keep opening demo balances and bank reconciliations intact.
  t[P] = sides[P].map(([side], i) => ({
    id: uid(),
    ref: ref('CH', i),
    date,
    party: t[C][0].id,
    side,
    currency: 'TRY',
    rate: 1,
    foreignAmount: 400,
    amount: 400,
    description: i ? 'Düzeltme iptali' : 'Bakiye düzeltmesi',
  }))
  t[A] = sides[A].map(([side], i) => ({
    id: uid(),
    ref: ref('HH', i),
    date,
    bank: t[B][2].id,
    side,
    amount: 750,
    description: i ? 'Atölye bakımı' : 'Kasa girişi',
  }))
  t[E] = [
    {
      id: uid(),
      ref: ref('MS', 0),
      category: 'Bakım',
      department: 'Hızar',
      description: 'Atölye bakımı',
      ...mirror(A, t[A][1]),
    },
  ]
}
const textOk = (v) => typeof v === 'string' && !!v.trim()
const validMoney = (v) => Number.isFinite(v) && v > 0 && v <= 1e12 && rnd(v) === v
const plate = (v) => norm(v).replace(/[\s-]/g, '')
function issue(t, r, all, tables) {
  const find = (k, id) => tables[k]?.find((x) => x.id === id)
  if (t === V) {
    if (!textOk(r.code) || !plate(r.code) || !textOk(r.name)) return 'Plaka ve araç adı zorunlu.'
    if (all.some((a) => plate(a.code) === plate(r.code))) return 'Bu plaka zaten kayıtlı.'
    return
  }
  if (
    !textOk(r.ref) ||
    !/^\d{4}-\d\d-\d\d$/.test(r.date) ||
    r.date <= '0001-01-01' ||
    !Number.isFinite(Date.parse(r.date)) ||
    new Date(r.date).toISOString().slice(0, 10) !== r.date
  )
    return 'Tarih ve referansı kontrol edin.'
  if (all.some((x) => norm(x.ref) === norm(r.ref))) return 'Bu referans zaten kayıtlı.'
  if (t === S) {
    if (!find(V, r.vehicle) || !!find(SALE, r.invoice) === !!find(BUY, r.invoice))
      return 'Araç ve fatura seçin.'
    if (
      !statuses.includes(r.paymentStatus) ||
      !responsibilities.includes(r.paymentResponsibility) ||
      !(r.freight === 0 || validMoney(r.freight))
    )
      return 'Nakliye bedelini ve ödeme bilgilerini kontrol edin.'
    if (
      all.some(
        (x) =>
          x.date === r.date &&
          x.invoice === r.invoice &&
          x.vehicle === r.vehicle &&
          x.freight === r.freight,
      )
    )
      return 'Bu tarih, araç, fatura ve bedelle sevkiyat zaten mevcut.'
    return
  }
  if (!validMoney(r.amount)) return 'Pozitif bir tutar girin. Örnek: 1.250,50'
  if (t !== P && !find(B, r.bank)) return 'Hesap seçin.'
  if (t === E) {
    if (!categories.includes(r.category) || !departments.includes(r.department))
      return 'Kategori ve bölüm seçin.'
    if (r.source || r.sourceTable) {
      if (![PAY, A].includes(r.sourceTable)) return 'Geçersiz masraf kaynağı.'
      const x = find(r.sourceTable, r.source)
      if (!sourceOK(r.sourceTable, x) || x.date !== r.date || x.amount !== r.amount || x.bank !== r.bank)
        return 'Kaynak çıkışla masraf bilgileri uyuşmuyor.'
      if (all.some((a) => a.sourceTable === r.sourceTable && a.source === r.source))
        return 'Bu hareket zaten sınıflandırıldı.'
      return
    }
  } else if (!sides[t].some(([s]) => s === r.side)) return 'Hareket yönünü kontrol edin.'
  if (t === P) {
    if (!find(C, r.party)) return 'Cari seçin.'
    if (
      r.currency !== (find(C, r.party).currency || 'TRY') ||
      !/^[A-Z]{3}$/.test(r.currency) ||
      !validMoney(r.foreignAmount) ||
      !Number.isFinite(r.rate) ||
      r.rate <= 0 ||
      (r.currency === 'TRY' && r.rate !== 1) ||
      rnd(r.foreignAmount * r.rate) !== r.amount
    )
      return 'Tutar, para birimi ve kuru kontrol edin.'
  }
  const duplicate = all.find(
    (x) =>
      x.date === r.date &&
      x.amount === r.amount &&
      x.party === r.party &&
      x.bank === r.bank &&
      x.side === r.side &&
      x.category === r.category &&
      x.department === r.department &&
      norm(x.description) === norm(r.description),
  )
  if (duplicate) return 'Aynı bilgilerle kayıt mevcut: ' + duplicate.ref
}
function valid(t) {
  return [V, S, P, A, E].every(
    (k) =>
      Array.isArray(t[k]) &&
      t[k].every(
        (r, i, a) =>
          r &&
          textOk(r.id) &&
          !a.slice(0, i).some((x) => x.id === r.id) &&
          !issue(k, r, a.slice(0, i), t),
      ),
  )
}

export {
  valid,
  issue,
  sourceOK,
  mirror,
  seed,
  categories,
  departments,
  statuses,
  responsibilities,
  sides,
  notes,
}
