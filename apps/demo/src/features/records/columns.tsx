import { Badge, type Column, type DataFilter, type Tone } from '@defter/ui'
import { itemTable, accountTable, invoices } from '../../domain/navigation'
import { amountSum, rowTotal } from '../../domain/values'
import { moveKind } from '../../domain/moves'
import type { Model } from '../../domain/model'
import type { Row } from '../../domain/types'

export function tone(status: string): Tone {
  if (
    [
      'Kapandı',
      'Aktif',
      'Mutabık',
      'Faturalandı',
      'Ödendi',
      'İşlendi',
      'Onaylandı',
      'Tahsil edildi',
    ].includes(status)
  )
    return 'success'
  if (['Vadesi geçti', 'Ödenmedi', 'Fark var', 'Karşılıksız', 'Reddedildi'].includes(status))
    return 'danger'
  if (['Kısmi', 'Ödeme bekliyor', 'Portföyde', 'Siparişte', 'Gönderildi'].includes(status))
    return 'warning'
  if (['İptal edildi', 'Taslak', 'Pasif', 'İade edildi'].includes(status)) return 'neutral'
  if (status === 'Ciro edildi') return 'purple'
  return 'info'
}
type Col = Column<Row>
export function columnsFor(t: string, m: Model): Col[] {
  const { money, balance, label, books, fmt, state, quantities } = m
  const date: Col = {
    label: 'Tarih',
    get: (x) => x.date,
    nowrap: true,
    render: (x) => (x.date ? fmt(x.date) : '—'),
  }
  const ref: Col = { label: 'Referans', get: (x) => x.ref, link: true }
  const desc: Col = { label: 'Açıklama', get: (r) => r.description }
  const code: Col = { label: 'Kod', get: (r) => r.code }
  const name: Col = { label: 'Ad', get: (x) => x.name, link: true }
  const party: Col = {
    label: 'Cari',
    get: (x) => label('cariler', x.party) || x.other || x.contact || x.otherName || 'Diğer',
  }
  const bank: Col = { label: 'Hesap', get: (x) => label(accountTable, x.bank) }
  const amount = (label: string, fn: (r: Row) => number | undefined, price = false): Col => ({
    label,
    get: fn,
    numeric: true,
    render: (r) => {
      const value = fn(r)
      return value == null ? '—' : price ? m.unitPrice(value) : money(value)
    },
    summary: price ? undefined : (list) => money(amountSum(list, fn)),
  })
  const amt = amount('Tutar', rowTotal)
  const status = (fn: (r: Row) => string): Col => ({
    label: 'Durum',
    get: fn,
    render: (x) => <Badge tone={tone(fn(x))}>{fn(x)}</Badge>,
  })
  const standard = status((x) => state(t, x))
  if (t === 'cariler') {
    const sum = (r: Row) => books.party(r.id)
    return [
      code,
      name,
      { label: 'Telefon', get: (r) => r.phone },
      { label: 'E-posta', get: (r) => r.email },
      {
        label: 'Bakiye (TL)',
        get: sum,
        numeric: true,
        render: (r) => balance(sum(r)),
        summary: (list) => balance(amountSum(list, sum)),
      },
      { label: 'Grup', get: (r) => r.group },
      { label: 'Döviz', get: (r) => r.currency || 'TRY' },
    ]
  }
  if (t === accountTable)
    return [
      code,
      name,
      { label: 'Tür', get: (x) => x.type },
      amount('Açılış', (x) => x.opening),
      amount('Bakiye', (x) => books.bank(x.id)),
    ]
  if (t === itemTable)
    return [
      code,
      { ...name, label: 'Ürün' },
      { label: 'Birim', get: (x) => x.unit },
      amount('Alış fiyatı', (x) => x.cost, true),
      amount('Satış fiyatı', (x) => x.price, true),
      {
        label: 'Stok',
        numeric: true,
        get: (x) => (x.kind === 'service' ? null : books.stock(x.id)),
        render: (x) => (x.kind === 'service' ? '—' : books.quantity(books.stock(x.id))),
        summary: (list) =>
          quantities(
            list.filter((x) => x.kind !== 'service'),
            (x) => books.stock(x.id),
            (x) => x.unit,
          ),
      },
      { label: 'Tür', get: (x) => (x.kind === 'service' ? 'Hizmet' : 'Ürün') },
      status((x) => (x.active === 'no' ? 'Pasif' : 'Aktif')),
    ]
  if (invoices.includes(t))
    return [
      date,
      ref,
      party,
      { label: 'Vade', nowrap: true, get: (x) => x.due, render: (x) => (x.due ? fmt(x.due) : '—') },
      amt,
      amount('Kalan', (x) => books.open(t, x)),
      standard,
    ]
  if (t === 'receipts')
    return [
      date,
      ref,
      party,
      { label: 'Hesap / Yöntem', get: (x) => x.method || bank.get(x) },
      desc,
      amt,
    ]
  if (t === 'journal-entries') return [date, ref, desc, amt]
  if (t === 'contact-moves')
    return [
      date,
      ref,
      {
        label: 'İşlem',
        get: moveKind,
        render: (x) => (
          <Badge tone={x.balanceType === 'offset' ? 'info' : 'purple'}>{moveKind(x)}</Badge>
        ),
      },
      { ...party, label: 'Ödeyen / Kaynak' },
      { label: 'Alan / Hedef', get: (x) => label('cariler', x.toParty) },
      desc,
      amt,
    ]
  return [date, ref, party, desc, amt, standard]
}

export function filtersFor(t: string, columns: Col[], m: Model) {
  const filters: DataFilter<Row>[] = []
  if (t === 'contact-moves' || columns.some((c) => c.label === 'Cari')) {
    filters.push({
      key: 'party',
      label: 'Cari',
      options: m.choices('cariler', 'Tümü'),
      match: (x, v) => [x.party, x.toParty].includes(v),
    })
  }
  for (const label of ['Durum', 'Grup', 'Tür']) {
    const col = columns.find((c) => c.label === label)
    if (!col) continue
    const values = Array.from(
      new Set(
        m
          .rows(t)
          .map((x) => String(col.get(x) || ''))
          .filter(Boolean),
      ),
    )
    if (!values.length) continue
    filters.push({
      key: label,
      label,
      options: [['', 'Tümü'], ...values],
      match: (x, v) => col.get(x) === v,
    })
  }
  return filters
}
