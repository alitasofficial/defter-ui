import { useState } from 'react'
import { useDemo } from '../app/Demo'
import {
  Button,
  Card,
  EmptyState,
  InfoGrid,
  Input,
  LinkButton,
  PageHeader,
  Select,
  Table,
  Textarea,
} from '../components'
import { accountTable, invoices, itemTable, pathFor, single } from '../domain/navigation'
import {
  categories,
  departments,
  issue,
  mirror,
  notes,
  responsibilities,
  sides,
  sourceOK,
  statuses,
} from '../domain/trade'
import { caption, decimal, inputNumber, rnd, today } from '../domain/values'
import type { Fields, Line, Row } from '../domain/types'
import './operations.css'

export function PackingList() {
  const {
    route: { id },
    get,
    rows,
    fmt,
    num,
    quantities,
  } = useDemo()
  const r = get(invoices[0], id)
  if (!r)
    return (
      <EmptyState
        title="Fatura bulunamadı."
        action={<LinkButton href="#sales-invoices">Faturalara dön</LinkButton>}
      />
    )
  const party = get('cariler', r.party)
  const lines = r.lines || []
  const ships = rows('shipments').filter((x) => x.invoice === r.id)
  const quantity = (rows: Line[]) =>
    quantities(
      rows,
      (l) => l.qty,
      (l) => l.unit || get(itemTable, l.item)?.unit,
    )
  return (
    <>
      <PageHeader
        title="Paket listesi"
        actions={
          <>
            <LinkButton href={'#' + pathFor(invoices[0], r.id)} icon="arrow-left">
              Faturaya dön
            </LinkButton>
            <Button icon="printer" onClick={() => window.print()}>
              Yazdır
            </Button>
          </>
        }
      />
      <Card title={'Satış faturası · ' + r.ref}>
        <InfoGrid
          items={[
            ['Tarih', fmt(r.date)],
            ['Alıcı', party?.name || r.other || r.otherName || '—'],
            ['Teslim adresi', r.shipping || party?.shipping || party?.billing || '—'],
            ...ships.map(
              (s) =>
                [
                  'Sevkiyat',
                  <>
                    <a href={'#' + pathFor('shipments', s.id)}>{s.ref}</a> · {fmt(s.date)} ·{' '}
                    {caption(get('vehicles', s.vehicle))}
                  </>,
                ] as [string, React.ReactNode],
            ),
          ]}
        />
        <div className="mt">
          <Table
            label="Paket listesi"
            headers={['Sıra', 'Stok kodu', 'Ürün / Açıklama', 'Miktar']}
            numeric={[3]}
            rows={lines.map((l, i) => {
              const item = get(itemTable, l.item)
              return [
                i + 1,
                item?.code || '—',
                [...new Set([item?.name, l.description])].filter(Boolean).join(' · '),
                quantity([l]),
              ]
            })}
            totals={['Toplam', '', num(lines.length, 0) + ' satır', quantity(lines)]}
          />
        </div>
        <div className="signatures">
          <span>Teslim eden</span>
          <span>Teslim alan</span>
        </div>
      </Card>
    </>
  )
}

export default function TradeForm({ record: r = {} }: { record?: Partial<Row> }) {
  const {
    route: { key: t, query },
    commit,
    toast,
    nextRef,
    choices,
    rows,
    label,
    get,
    fx,
    fmt,
    company,
    money,
  } = useDemo()
  const vehicle = t === 'vehicles',
    shipment = t === 'shipments',
    expense = t === 'expenses',
    account = t === 'account-movements',
    contact = t === 'party-movements'
  const back = '#' + (r.id ? pathFor(t, r.id) : t)
  const initialSource = r.source || (!r.id && query.get('source'))
  const [origin, setOrigin] = useState(
    expense && initialSource ? (r.sourceTable || query.get('sourceTable')) + ':' + initialSource : '',
  )
  const [sourceTable, sourceId] = origin.split(':')
  const source = origin ? get(sourceTable, sourceId) : undefined
  const [party, setParty] = useState(r.party || query.get('party') || '')
  const [date, setDate] = useState(r.date || today())
  const [amount, setAmount] = useState(inputNumber(r.foreignAmount))
  const [customRate, setCustomRate] = useState<string>()
  const currency = fx.code(party)
  const rate =
    currency === 'TRY'
      ? '1'
      : (customRate ??
        inputNumber(r.party === party && r.date === date ? r.rate : fx.rate(currency, date)))
  const equivalent = rnd(decimal(rate, 8) * decimal(amount))
  const payments = expense
    ? ['payments', 'account-movements'].flatMap((k) =>
        rows(k)
          .filter(
            (x) =>
              sourceOK(k, x) &&
              !rows(t).some((a) => a.id !== r.id && a.source === x.id && a.sourceTable === k),
          )
          .map(
            (x) =>
              [
                k + ':' + x.id,
                [
                  single(k),
                  x.ref,
                  fmt(x.date),
                  label(accountTable, x.bank),
                  money(x.amount),
                  label('cariler', x.party),
                  x.description,
                ]
                  .filter(Boolean)
                  .join(' · '),
              ] as const,
          ),
      )
    : []
  if (origin && !payments.some(([k]) => k === origin))
    return (
      <EmptyState
        title="Bu çıkış bulunamadı veya zaten sınıflandırıldı."
        action={<LinkButton href="#expenses">Masraflara dön</LinkButton>}
      />
    )
  const lockedSource =
    account && r.id && rows('expenses').some((x) => x.sourceTable === t && x.source === r.id)
  if (lockedSource)
    return (
      <EmptyState
        title="Önce bağlı masraf sınıflandırmasını kaldırın."
        action={<LinkButton href={back}>Geri</LinkButton>}
      />
    )
  function save(data: Fields) {
    const x: Row = { ...data, id: r.id || '' }
    if (vehicle) x.code = data.code.toLocaleUpperCase('tr')
    if (shipment) x.freight = decimal(data.freight)
    if (contact)
      Object.assign(x, {
        currency,
        rate: decimal(rate, 8),
        foreignAmount: decimal(amount),
        amount: equivalent,
      })
    if (expense || account) {
      if (source) Object.assign(x, mirror(sourceTable, source))
      else x.amount = decimal(data.amount)
    }
    const error = issue(
      t,
      x,
      rows(t).filter((a) => a.id !== x.id),
      company.tables,
    )
    if (error) return toast(error)
    commit(t, x)
  }
  return (
    <>
      <PageHeader
        title={(r.id ? 'Düzenle · ' : 'Yeni ') + single(t)}
        actions={
          <LinkButton href={back} icon="arrow-left">
            Geri
          </LinkButton>
        }
      />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(
            Object.fromEntries(
              Array.from(new FormData(e.currentTarget), ([key, v]) => [key, String(v).trim()]),
            ) as Fields,
          )
        }}
      >
        <Card
          title={single(t)}
          footer={
            <>
              <span>
                {source
                  ? 'Bu masraf yalnızca sınıflandırılır. Hesaptan tekrar düşülmez.'
                  : (notes as Fields)[t] || 'Plaka benzersiz olmalıdır.'}
              </span>
              {contact && <strong aria-live="polite">TL karşılığı · {money(equivalent)}</strong>}
            </>
          }
        >
          <div className="field-grid">
            {vehicle ? (
              <>
                <Input name="code" label="Plaka" defaultValue={r.code} required />
                <Input name="name" label="Araç adı / Türü" defaultValue={r.name} required />
                <Input name="driver" label="Şoför" defaultValue={r.driver} />
                <Input name="phone" label="Telefon" type="tel" defaultValue={r.phone} />
              </>
            ) : (
              <>
                <Input name="ref" label="Referans" defaultValue={r.ref || nextRef(t)} required />
                <Input
                  name="date"
                  label="Tarih"
                  type="date"
                  value={source?.date || date}
                  onChange={(e) => {
                    setDate(e.target.value)
                    setCustomRate(undefined)
                  }}
                  required
                  disabled={!!source}
                />
              </>
            )}
            {shipment && (
              <>
                <Select
                  name="invoice"
                  label="Fatura"
                  required
                  defaultValue={r.invoice || query.get('invoice') || ''}
                  options={[
                    ['', 'Fatura seçin…'],
                    ...invoices.flatMap((k, i) =>
                      rows(k).map(
                        (x) =>
                          [
                            x.id,
                            [i ? 'Alış' : 'Satış', x.ref, label('cariler', x.party)].join(' · '),
                          ] as const,
                      ),
                    ),
                  ]}
                />
                <Select
                  name="vehicle"
                  label="Araç"
                  required
                  options={choices('vehicles')}
                  defaultValue={r.vehicle || query.get('vehicle') || ''}
                />
                <Input
                  name="freight"
                  label="Nakliye bedeli (₺)"
                  defaultValue={inputNumber(r.freight || 0)}
                  inputMode="decimal"
                  required
                />
                <Select
                  name="paymentResponsibility"
                  label="Nakliyeyi ödeyen"
                  required
                  options={responsibilities}
                  defaultValue={r.paymentResponsibility}
                />
                <Select
                  name="paymentStatus"
                  label="Ödeme durumu"
                  required
                  options={statuses}
                  defaultValue={r.paymentStatus}
                />
              </>
            )}
            {expense && (
              <>
                <Select
                  label="Kaynak"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  disabled={!!r.id}
                  options={[['', 'Yeni masraf · Hesaptan düş'], ...payments]}
                />
                <Select
                  name="category"
                  label="Kategori"
                  options={[['', 'Seçin…'], ...categories]}
                  required
                  defaultValue={r.category}
                />
                <Select
                  name="department"
                  label="Bölüm"
                  options={departments}
                  required
                  defaultValue={r.department || 'Genel'}
                />
              </>
            )}
            {(account || expense) && (
              <Select
                key={'bank' + origin}
                name="bank"
                label="Kasa / Banka"
                options={choices(accountTable)}
                defaultValue={source?.bank || r.bank || query.get('bank') || ''}
                required
                disabled={!!source}
              />
            )}
            {contact && (
              <Select
                name="party"
                label="Cari"
                value={party}
                onChange={(e) => {
                  setParty(e.target.value)
                  setCustomRate(undefined)
                }}
                options={choices('cariler')}
                required
              />
            )}
            {(account || contact) && (
              <Select
                name="side"
                label="Hareket yönü"
                required
                options={sides[t as keyof typeof sides] as [string, string][]}
                defaultValue={r.side}
              />
            )}
            {contact && (
              <>
                <Input
                  label={'Tutar (' + currency + ')'}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputMode="decimal"
                  required
                />
                <Input
                  label="Kur (₺)"
                  value={rate}
                  onChange={(e) => setCustomRate(e.target.value)}
                  inputMode="decimal"
                  readOnly={currency === 'TRY'}
                  required
                />
              </>
            )}
            {(account || expense) && (
              <Input
                name="amount"
                key={'amount' + origin}
                label="Tutar (₺)"
                inputMode="decimal"
                defaultValue={inputNumber(source?.amount ?? r.amount)}
                disabled={!!source}
                required
              />
            )}
            <Textarea
              key={'description' + origin}
              name="description"
              label="Açıklama"
              maxLength={500}
              defaultValue={r.description || source?.description}
            />
          </div>
        </Card>
        <div className="actions">
          <Button icon="check" type="submit" variant="primary">
            {r.id ? 'Güncelle' : 'Kaydet'}
          </Button>
          <LinkButton href={back}>Vazgeç</LinkButton>
        </div>
      </form>
    </>
  )
}
