import { useState } from 'react'
import { useDemo } from '../app/Demo'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LinkButton,
  PageHeader,
  Select,
  Table,
} from '../components'
import { itemTable, pathFor, single, title } from '../domain/navigation'
import type { Row, Line } from '../domain/types'
import { caption, decimal, inputNumber, today, validDate } from '../domain/values'
import { q, statuses } from '../domain/inventory'
import { csv } from '../domain/files'
import './operations.css'

type Model = ReturnType<typeof useDemo>
const isCount = (k: string) => k === 'stock-counts'
const columns = (count: boolean) => [
  'Ürün',
  'Birim',
  'Sistem',
  ...(count ? ['Sayılan', 'Fark'] : ['Değişim', 'Son stok']),
]
function snapshot(m: Model, old: Partial<Row>, item: string, value: number, date: string): Line {
  const count = isCount(m.route.key)
  const previous =
    !count && old.id && old.date! <= date ? old.lines?.find((l) => l.item === item)?.qty : 0
  const system = q(m.books.stock(item, date) - (previous || 0))
  return count ? { item, system, counted: value, qty: q(value - system) } : { item, system, qty: value }
}
function total(m: Model, lines: Line[]) {
  const count = isCount(m.route.key)
  const units = (value: (l: Line) => number | undefined) =>
    m.quantities(lines, value, (x) => m.get(itemTable, x.item)?.unit)
  return [
    'Toplam',
    '',
    units((l) => l.system),
    units((l) => (count ? l.counted : l.qty)),
    units((l) => (count ? l.qty : q(l.system! + l.qty!))),
  ]
}
function save(m: Model, x: Row) {
  const k = m.route.key,
    count = isCount(k)
  if (!validDate(x.date || '') || !x.ref?.trim()) return m.toast('Geçerli tarih ve referans girin.')
  const lines = x.lines || []
  if (
    x.status === 'posted' &&
    m
      .rows(k)
      .some(
        (r) =>
          r.id !== x.id &&
          r.date === x.date &&
          r.status === 'posted' &&
          (count
            ? r.lines?.some((l) => lines.some((a) => a.item === l.item))
            : r.lines?.length === lines.length &&
              r.lines.every((l) => lines.some((a) => a.item === l.item && a.qty === l.qty))),
      )
  )
    return m.toast(
      count ? 'Bu tarihte aynı ürünün sayımı zaten işlenmiş.' : 'Bu tarihte aynı düzeltme zaten var.',
    )
  m.commit(k, x)
}

function View({ x }: { x: Row }) {
  const m = useDemo()
  const {
    route: { key: k },
    ask,
    remove,
    books,
    fmt,
    get,
  } = m
  const count = isCount(k),
    draft = x.status === 'draft',
    canEdit = !count || draft
  const lines = draft ? x.lines!.map((l) => snapshot(m, x, l.item!, l.counted!, x.date!)) : x.lines!
  const heads = columns(count)
  const data = lines.map((l) => {
    const item = get(itemTable, l.item)
    const qty = books.quantity
    return [
      caption(item),
      item?.unit || '',
      qty(l.system),
      qty(count ? l.counted : l.qty),
      qty(count ? l.qty : q(l.system! + l.qty!)),
    ]
  })
  const totals = total(m, lines)
  const status = statuses[x.status as keyof typeof statuses]
  const change = (status: string) => save(m, { ...x, lines, status })
  return (
    <>
      <PageHeader
        title={single(k) + ' · ' + x.ref}
        actions={
          <>
            {draft && (
              <Button
                variant="primary"
                icon="check"
                onClick={() =>
                  ask({
                    title: 'Sayım stoka işlensin mi?',
                    body: 'Stoklara yalnızca gösterilen farklar uygulanacak.',
                    accept: 'Stoka işle',
                    run: () => change('posted'),
                  })
                }
              >
                Stoka işle
              </Button>
            )}
            {canEdit && (
              <LinkButton icon="pencil" href={'#' + k + '/edit/' + x.id}>
                Düzenle
              </LinkButton>
            )}
            <Button icon="download" onClick={() => csv(x.ref || single(k), [heads, ...data, totals])}>
              CSV
            </Button>
            <Button icon="printer" onClick={() => window.print()}>
              Yazdır
            </Button>
            {count && x.status !== 'cancelled' && (
              <Button
                variant="danger"
                onClick={() =>
                  ask({
                    title: 'Sayım iptal edilsin mi?',
                    body: draft ? 'Taslak kapatılacak.' : 'İşlenen farkların stok etkisi geri alınacak.',
                    accept: 'Sayımı iptal et',
                    run: () => change('cancelled'),
                  })
                }
              >
                Sayımı iptal et
              </Button>
            )}
            {(canEdit || x.status === 'cancelled') && (
              <Button icon="trash-2" variant="danger" onClick={() => remove(k, [x], true)}>
                Sil
              </Button>
            )}
          </>
        }
      />
      <Card
        title={[fmt(x.date), x.description].filter(Boolean).join(' · ')}
        extra={<Badge tone={x.status === 'posted' ? 'success' : 'neutral'}>{status}</Badge>}
        padded={false}
      >
        <Table
          label={single(k)}
          headers={heads}
          numeric={[2, 3, 4]}
          totals={totals}
          rows={data.map((r, i) => [
            <a href={'#stock-ledger?item=' + lines[i].item}>{r[0]}</a>,
            ...r.slice(1),
          ])}
        />
      </Card>
      <p className="hint">
        {draft
          ? 'Taslak stoku etkilemez. Sistem miktarı ve fark sayım tarihine göre yeniden hesaplanır.'
          : x.status === 'cancelled'
            ? 'İptal edilen sayım stoku etkilemez.'
            : 'İşlem anındaki miktarlar gösterilir.'}
      </p>
      <LinkButton href={'#' + k} icon="arrow-left">
        {title(k)}
      </LinkButton>
    </>
  )
}
function Edit({ x }: { x: Partial<Row> }) {
  const m = useDemo()
  const {
    route: { key: k },
    nextRef,
    choices,
    books,
    get,
    toast,
  } = m
  const count = isCount(k)
  const [date, setDate] = useState(x.date || today())
  const [draft, setDraft] = useState(() =>
    (x.lines || [{}]).map((l) => ({
      item: l.item || '',
      value: inputNumber(count ? l.counted : l.qty),
    })),
  )
  const options = choices(itemTable, 'Ürün seçin…', (r) => r.kind !== 'service')
  if (options.length === 1)
    return (
      <>
        <PageHeader title={single(k)} />
        <EmptyState
          title="Önce ürün ekleyin."
          action={
            <LinkButton href="#inventory-items/new" icon="plus">
              Yeni ürün
            </LinkButton>
          }
        />
      </>
    )
  const lines = draft.map(({ item, value }) => snapshot(m, x, item, decimal(value, 8, !count), date))
  const ok = (l: Line) =>
    !!l.item &&
    Number.isFinite(l.qty) &&
    Math.abs(l.qty!) <= 1e12 &&
    Number.isFinite(l.system) &&
    Math.abs(l.system!) <= 1e12 &&
    (count ? l.counted! >= 0 : l.qty !== 0)
  function edit(i: number, patch: Partial<(typeof draft)[number]>) {
    setDraft(draft.map((l, j) => (i === j ? { ...l, ...patch } : l)))
  }
  const qty = books.quantity
  const add = () => setDraft([...draft, { item: '', value: '' }])
  return (
    <>
      <PageHeader title={(x.id ? 'Düzenle · ' : 'Yeni ') + single(k)} />
      <form
        className="stock-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!lines.every(ok))
            return toast(
              'Ürünü ve miktarı kontrol edin. ' +
                (count ? 'Negatif sayılamaz.' : 'Değişim sıfır olamaz.'),
            )
          if (new Set(lines.map((l) => l.item)).size !== lines.length)
            return toast('Bir ürün yalnızca bir satırda bulunabilir.')
          const form = new FormData(e.currentTarget)
          save(m, {
            id: x.id || '',
            date,
            lines,
            ref: String(form.get('ref')).trim(),
            description: String(form.get('description')).trim(),
            status: count ? 'draft' : 'posted',
          })
        }}
      >
        <Card>
          <div className="field-grid">
            <Input
              label="Tarih"
              type="date"
              value={date}
              required
              onChange={(e) => setDate(e.target.value)}
            />
            <Input label="Referans" name="ref" defaultValue={x.ref || nextRef(k)} required />
            <Input label="Açıklama" name="description" defaultValue={x.description} />
          </div>
        </Card>
        <Card
          title={
            count
              ? 'Fiilî miktarı girin. Sayılmayan ürünleri eklemeyin.'
              : 'Giriş için pozitif, çıkış için negatif miktar girin.'
          }
          padded={false}
          extra={
            <Button icon="plus" onClick={add}>
              Satır ekle
            </Button>
          }
          footer={
            <>
              <Button type="submit" variant="primary">
                {count ? 'Taslağı kaydet' : 'Kaydet'}
              </Button>
              <LinkButton href={'#' + (x.id ? pathFor(k, x.id) : k)}>Vazgeç</LinkButton>
            </>
          }
        >
          <Table
            label="Stok satırları"
            headers={[...columns(count), '']}
            numeric={[2, 3, 4]}
            totals={[...total(m, lines.filter(ok)), '']}
            rows={lines.map((l, i) => [
              <Select
                aria-label="Ürün"
                value={l.item}
                onChange={(e) => edit(i, { item: e.target.value })}
                options={options}
                required
              />,
              get(itemTable, l.item)?.unit,
              l.item ? qty(l.system) : '—',
              <Input
                aria-label={count ? 'Sayılan' : 'Değişim'}
                value={draft[i].value}
                onChange={(e) => edit(i, { value: e.target.value })}
                inputMode={count ? 'decimal' : 'text'}
                required
              />,
              ok(l) ? qty(count ? l.qty : q(l.system! + l.qty!)) : '—',
              <Button
                size="small"
                variant="danger"
                icon="trash-2"
                onClick={() =>
                  setDraft(
                    lines.length === 1 ? [{ item: '', value: '' }] : draft.filter((_, j) => i !== j),
                  )
                }
              >
                Kaldır
              </Button>,
            ])}
          />
        </Card>
      </form>
    </>
  )
}
export default function Stock({ record }: { record?: Partial<Row> }) {
  const {
    route: { key, action },
  } = useDemo()
  return record?.id && (action === 'view' || (isCount(key) && record.status !== 'draft')) ? (
    <View x={record as Row} />
  ) : (
    <Edit x={record || {}} />
  )
}
