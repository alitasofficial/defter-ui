import { Badge, type Tone, type Column, type DataFilter } from '../components'
import { itemTable, accountTable, master, invoices, pathFor } from '../domain/navigation'
import { amountSum, caption, rowTotal } from '../domain/values'
import { moveKind } from '../domain/moves'
import { statuses as stockStatuses } from '../domain/inventory'
import { manualColumns } from './ledgerColumns'
import type { Model } from '../domain/model'
import type { Row, Line } from '../domain/types'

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
  const { money, num, balance, label, get, books, fmt, state, quantities } = m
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
  const amount = (label: string, fn: (r: Row) => number | undefined, total = true): Col => ({
    label,
    get: fn,
    numeric: true,
    render: (r) => (fn(r) != null ? money(fn(r)) : '—'),
    summary: total ? (list) => money(amountSum(list, fn)) : undefined,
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
      amount('Alış fiyatı', (x) => x.cost, false),
      amount('Satış fiyatı', (x) => x.price, false),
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
  if (t === 'vehicles')
    return [
      { ...code, link: true, label: 'Plaka' },
      { ...name, link: false, label: 'Araç' },
      { label: 'Şoför', get: (x) => x.driver },
      { label: 'Telefon', get: (x) => x.phone },
      desc,
    ]
  if (master.includes(t)) return [code, name, date, desc, ...(t === 'folders' ? [] : [amt])]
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
  if (t === 'bank-reconciliations')
    return [
      date,
      ref,
      bank,
      amt,
      amount('Fark', (x) => books.bank(x.bank, x.date) - (x.amount || 0)),
      standard,
    ]
  if (t === 'inter-account-transfers')
    return [date, ref, bank, { label: 'Alıcı', get: (r) => label(accountTable, r.toBank) }, desc, amt]
  if (['receipts', 'payments'].includes(t))
    return [
      date,
      ref,
      party,
      { label: 'Hesap / Yöntem', get: (x) => x.method || bank.get(x) },
      desc,
      amt,
    ]
  if (['expense-claims', 'payslips'].includes(t))
    return [date, ref, { label: 'Personel', get: (x) => label('employees', x.employee) }, desc, amt]
  if (
    [
      'journal-entries',
      'amortization-entries',
      'depreciation-entries',
      'production-orders',
      'inventory-write-offs',
      'inventory-transfers',
    ].includes(t)
  )
    return [date, ref, desc, amt]
  if (t === 'shipments') {
    const invoice = (x: Row) => get(invoices[0], x.invoice) || get(invoices[1], x.invoice)
    return [
      date,
      ref,
      {
        label: 'Fatura',
        get: (x) => invoice(x)?.ref,
        render: (x) => (
          <a href={'#' + pathFor(get(invoices[0], x.invoice) ? invoices[0] : invoices[1], x.invoice!)}>
            {invoice(x)?.ref}
          </a>
        ),
      },
      { label: 'Cari', get: (x) => label('cariler', invoice(x)?.party) },
      { label: 'Araç', get: (x) => caption(get('vehicles', x.vehicle)) },
      { label: 'Ödeyen', get: (x) => x.paymentResponsibility },
      status((x) => x.paymentStatus || ''),
      amount('Nakliye', (x) => x.freight),
    ]
  }
  if (t === 'expenses')
    return [
      date,
      ref,
      bank,
      { label: 'Kategori', get: (x) => x.category },
      { label: 'Bölüm', get: (x) => x.department },
      { label: 'Kaynak', get: (x) => (x.source ? label(x.sourceTable!, x.source) : 'Yeni çıkış') },
      desc,
      amt,
    ]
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
  if (t === 'account-movements' || t === 'party-movements') {
    const breakdown: Col[] =
      t === 'account-movements'
        ? [bank]
        : [
            party,
            {
              label: 'Orijinal tutar',
              get: (r) => r.foreignAmount,
              numeric: true,
              render: (r) => m.fx.show(r.foreignAmount, r.currency),
            },
            { label: 'Kur', get: (r) => r.rate, numeric: true },
          ]
    return [date, ref, ...breakdown, desc, ...manualColumns(m, t)]
  }
  if (t === 'stock-counts' || t === 'stock-adjustments') {
    const net = (lines: Line[]) =>
      quantities(
        lines,
        (x) => x.qty,
        (x) => get(itemTable, x.item)?.unit,
      ) || '—'
    return [
      date,
      ref,
      desc,
      status((x) => stockStatuses[x.status as keyof typeof stockStatuses]),
      {
        label: 'Satır',
        numeric: true,
        get: (x) => x.lines?.length,
        summary: (list) =>
          num(
            list.reduce((s, r) => s + (r.lines?.length || 0), 0),
            0,
          ),
      },
      {
        label: 'Net değişim',
        numeric: true,
        get: (r) => (r.status === 'posted' ? net(r.lines || []) : '—'),
        summary: (a) => net(a.filter((r) => r.status === 'posted').flatMap((x) => x.lines || [])),
      },
    ]
  }
  return [date, ref, party, desc, amt, standard]
}

export function filtersFor(t: string, columns: Col[], m: Model) {
  const filters: DataFilter<Row>[] = []
  if (t === 'contact-moves' || columns.some((c) => c.label === 'Cari')) {
    filters.push({
      key: 'party',
      label: 'Cari',
      options: m.choices('cariler', 'Tümü'),
      match: (x, v) =>
        t === 'shipments'
          ? (m.get(invoices[0], x.invoice) || m.get(invoices[1], x.invoice))?.party === v
          : [x.party, x.toParty].includes(v),
    })
  }
  for (const label of ['Durum', 'Kategori', 'Bölüm', 'Araç', 'Hesap', 'Grup', 'Tür']) {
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
