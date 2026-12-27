import { useState } from 'react'
import { useDemo, useTableView } from '../app/Demo'
import {
  Button,
  Card,
  DataTable,
  EmptyState,
  Input,
  LinkButton,
  PageHeader,
  Select,
  Tabs,
  type Column,
} from '../components'
import { pathFor } from '../domain/navigation'
import type { Cell, Fields, Line, Row } from '../domain/types'
import { amountSum, decimal, inputNumber, today, uid } from '../domain/values'
import { names, kinds, balances, problem, timberData } from '../domain/timber'
import './operations.css'

const t = 'timber'
type Model = ReturnType<typeof useDemo>
type Lot = { doc: Row; line: Line; left: number; arrivals: Row[] }
type VolumeRow = { doc: Row | null; values: Cell[]; id: string }
type Data = [(string | [string, number])[], [Row | null, Cell[]][]]
const kind = (k: string) => (kinds as Fields)[k]
const name = (k: string) => (names as Fields)[k]
const view = (x: Row) => pathFor(t, x.id)
const path = (k: string) => t + '/' + k
const lotsOf = (all: Row[], skip = '') => balances(all, skip) as Map<string, Lot>
function save(m: Model, old?: Row, row?: Row) {
  const all = m.rows(t),
    next = all.filter((x) => x !== old)
  if (row) next.unshift(row)
  if ([old, row].some((x) => x && m.locked(t, x))) return m.toast('Bu dönem kilitli.')
  const error = problem(next)
  if (error) return m.toast(error)
  if (old?.kind === 'purchases') {
    const lots = lotsOf(all)
    for (const line of old.lines || []) {
      const links = lots.get(line.id!)?.arrivals || []
      if (!links.length) continue
      const updated = row?.lines?.find((l) => l.id === line.id)
      if (
        !updated ||
        row?.forest !== old.forest ||
        updated.lot !== line.lot ||
        updated.species !== line.species ||
        updated.length !== line.length
      )
        return m.toast(
          'Geliş kaydı bulunan partinin işletmesi, numarası, türü veya boyu değiştirilemez.',
        )
      if (links.some((x) => m.locked(t, x))) return m.toast('Bağlı geliş kaydı kilitli.')
    }
  }
  const doc = (row || old)!
  const back = row ? view(row) : path(doc.kind!)
  m.change(
    (c) => {
      c.tables[t] = next
    },
    kind(doc.kind!) + ' · ' + doc.ref + (!row ? ' silindi' : old ? ' güncellendi' : ' oluşturuldu'),
    back,
  )
  m.go(back)
  m.toast(row ? 'Kayıt kaydedildi.' : 'Kayıt silindi.')
}
function Add({ type, primary = true }: { type: string; primary?: boolean }) {
  return (
    <LinkButton href={'#timber/new/' + type} variant={primary ? 'primary' : 'default'} icon="plus">
      Yeni {kind(type)}
    </LinkButton>
  )
}
function Screen({ type: k, record: x }: { type: string; record?: Row }) {
  const m = useDemo()
  const { rows, fmt, num, money, go, ask } = m
  const all = rows(t)
  const saved = useTableView(path(k), x?.id)
  const [cols, items] = timberData(all, fmt, k, x || null) as unknown as Data
  const grouped = ['drivers', 'sellers'].includes(k)
  const records = items.map(([doc, values], i) => ({ doc, values, id: String(i) }))
  const format = (v: number, p: number) => (Math.abs(p) === 2 ? money(v) : num(v, Math.abs(p)))
  const columns: Column<VolumeRow>[] = cols.map((col, i) => {
    const get = (x: VolumeRow) => x.values[i]
    if (Array.isArray(col)) {
      const [label, p] = col
      const scale = 10 ** p
      return {
        label,
        get,
        numeric: true,
        render: (x) => format(Number(get(x)), p),
        summary:
          p < 0
            ? undefined
            : (list) =>
                format(list.reduce((s, r) => s + Math.round(Number(get(r)) * scale), 0) / scale, p),
      }
    }
    if (col === 'Tarih') return { label: col, get: (r) => r.doc?.date, render: get }
    if (col === 'Son geliş')
      return {
        label: col,
        get: (r) => {
          const v = String(get(r))
          return v.includes('-') ? v : v.replaceAll('/', '.').split('.').reverse().join('')
        },
        render: get,
      }
    return {
      label: col,
      get,
      link: ['Kod', 'Referans'].includes(col) || (col === 'Alım' && k !== 'receipts'),
    }
  })
  const related = x
    ? all.filter(
        (r) =>
          (r.kind === 'receipts' &&
            k === 'purchases' &&
            r.lines?.some((l) => x.lines?.some((a) => a.id === l.source))) ||
          (r.kind === 'purchases' &&
            k === 'receipts' &&
            r.lines?.some((l) => x.lines?.some((a) => a.source === l.id))),
      )
    : []
  return (
    <DataTable
      {...saved}
      label={'Tomruk Takip · ' + name(k)}
      columns={columns}
      rows={records}
      rowKey={(r) => r.id}
      rowHref={grouped ? undefined : (r) => (r.doc ? '#' + view(r.doc) : undefined)}
      date={grouped ? undefined : (r) => r.doc?.date}
      search={(r) => [r.doc?.description, ...r.values].join(' ')}
      exportTotals
      selectable={!x}
      header={({ exportCsv }) => (
        <PageHeader
          title={x ? kind(k) + ' · ' + x.ref : 'Tomruk Takip'}
          actions={
            <>
              {x && (
                <>
                  <LinkButton href={'#' + path(k)} icon="arrow-left">
                    {name(k)}
                  </LinkButton>
                  <Button
                    variant="danger"
                    icon="trash-2"
                    onClick={() =>
                      ask({
                        title: kind(k) + ' silinsin mi?',
                        body: x.ref + ' demo kayıtlarından kaldırılacak.',
                        accept: 'Sil',
                        run: () => save(m, x),
                      })
                    }
                  >
                    Sil
                  </Button>
                  <LinkButton href={'#timber/edit/' + x.id} icon="pencil" variant="primary">
                    Düzenle
                  </LinkButton>
                </>
              )}
              <Button icon="download" onClick={exportCsv}>
                CSV
              </Button>
              <Button icon="printer" onClick={() => window.print()}>
                Yazdır
              </Button>
              {!x &&
                (k === 'stock' ? (
                  <>
                    <Add type="purchases" primary={false} />
                    <Add type="receipts" />
                  </>
                ) : (
                  kind(k) && <Add type={k} />
                ))}
            </>
          }
        />
      )}
      above={() => (
        <>
          <div className="bordered-tabs no-print">
            <Tabs
              label="Tomruk Takip"
              value={k}
              items={Object.entries(names).map(([value, label]) => ({ value, label }))}
              onChange={(v) => go(path(v))}
            />
          </div>
          {x && (
            <Card title={x.name}>
              {[fmt(x.date), x.description].filter(Boolean).join(' · ')}
              {!!related.length && (
                <div className="actions mt">
                  Bağlı belgeler{' '}
                  {related.map((r) => (
                    <a key={r.id} href={'#' + view(r)}>
                      {r.ref}
                    </a>
                  ))}
                </div>
              )}
            </Card>
          )}
        </>
      )}
    />
  )
}
function draftLine(l: Line = {}) {
  return {
    id: l.id || uid(),
    source: l.source || '',
    lot: l.lot || '',
    species: l.species || '',
    qty: inputNumber(l.qty),
    length: inputNumber(l.length),
    price: inputNumber(l.price),
  }
}
function Edit({ type: k, record: x }: { type: string; record?: Row }) {
  const m = useDemo()
  const { rows, label, num, money } = m
  const [lines, setLines] = useState(() => (x?.lines || [{}]).map(draftLine))
  const purchase = k === 'purchases',
    receipt = k === 'receipts',
    external = k === 'external',
    register = k === 'forests'
  const all = rows(t)
  const lots = [...lotsOf(all, x?.id).values()].filter((v) => v.left > 0)
  const forests = all.filter((r) => r.kind === 'forests')
  const prefix = ({ forests: 'Oİ', purchases: 'OGM', receipts: 'GT', external: 'HG' } as Fields)[k] + '-'
  let seq = 1
  while (all.some((r) => r.ref === prefix + seq)) seq++
  const head = (
    <PageHeader
      title={(x ? 'Düzenle · ' : 'Yeni ') + kind(k)}
      actions={
        <LinkButton href={'#' + path(k)} icon="arrow-left">
          {name(k)}
        </LinkButton>
      }
    />
  )
  if ((purchase && !forests.length) || (receipt && !lots.length))
    return (
      <>
        {head}
        <EmptyState
          title={receipt ? 'Kalanı olan alım partisi yok.' : 'Önce bir orman işletmesi ekleyin.'}
          action={<Add type={receipt ? 'purchases' : 'forests'} />}
        />
      </>
    )
  function edit(i: number, data: Fields) {
    setLines(lines.map((l, j) => (i === j ? { ...l, ...data } : l)))
  }
  const data: Line[] = lines.map((l) => ({
    id: l.id,
    qty: decimal(l.qty, 3),
    ...(receipt
      ? { source: l.source }
      : {
          lot: l.lot.trim(),
          species: l.species.trim(),
          length: decimal(l.length, 3),
          price: decimal(l.price),
        }),
  }))
  const volume = data.reduce((sum, l) => sum + (l.qty || 0), 0)
  const total = amountSum(
    data,
    (l) =>
      (l.qty || 0) * ((receipt ? lots.find((v) => v.line.id === l.source)?.line.price : l.price) || 0),
  )
  return (
    <>
      {head}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const fields = Object.fromEntries(
            Array.from(new FormData(e.currentTarget), ([k, v]) => [k, String(v).trim()]),
          ) as Fields
          const r: Row = { ...fields, id: x?.id || uid(), kind: k }
          if (!register) {
            r.lines = data
            r.name = purchase
              ? label(t, r.forest) + ' · ' + data.map((l) => l.lot).join(', ')
              : external
                ? r.seller
                : r.driver
          }
          save(m, x, r)
        }}
      >
        <Card>
          <div className="field-grid">
            <Input type="date" name="date" label="Tarih" defaultValue={x?.date || today()} required />
            <Input
              label={register ? 'İşletme kodu' : 'Referans'}
              name="ref"
              defaultValue={x?.ref || prefix + seq}
              required
            />
            {register ? (
              <Input name="name" label="İşletme adı" defaultValue={x?.name} required />
            ) : purchase ? (
              <Select
                label="Orman işletmesi"
                name="forest"
                options={m.choices(t, 'Seçin…', (r) => r.kind === 'forests')}
                defaultValue={x?.forest}
                required
              />
            ) : (
              <>
                {external && <Input name="seller" label="Satıcı" defaultValue={x?.seller} required />}
                <Input name="driver" label="Şoför" defaultValue={x?.driver} required />
                <Input name="plate" label="Plaka" defaultValue={x?.plate} />
              </>
            )}
            <Input name="description" label="Açıklama" defaultValue={x?.description} />
          </div>
        </Card>
        {!register && (
          <Card
            title={
              receipt
                ? 'Parti seçimi ve gelen miktar'
                : external
                  ? 'OGM harici tomruklar'
                  : 'Alım partileri'
            }
            extra={
              <Button icon="plus" size="small" onClick={() => setLines([...lines, draftLine()])}>
                Satır ekle
              </Button>
            }
            footer={
              <strong>
                Toplam · {num(volume, 3)} m³ · {money(total)}
              </strong>
            }
          >
            {lines.map((l, i) => (
              <div className="operation-row" key={l.id}>
                {receipt ? (
                  <Select
                    label="İşletme · Alım · Parti · Tür · Boy · Kalan"
                    value={l.source}
                    onChange={(e) => edit(i, { source: e.target.value })}
                    required
                    options={[
                      ['', 'Parti seçin…'],
                      ...lots.map(
                        ({ doc, line, left }) =>
                          [
                            line.id!,
                            [
                              label(t, doc.forest),
                              doc.ref,
                              line.lot,
                              line.species,
                              num(line.length, 3) + ' m',
                              num(left / 1000, 3) + ' m³',
                            ].join(' · '),
                          ] as const,
                      ),
                    ]}
                  />
                ) : (
                  <>
                    {purchase && (
                      <Input
                        label="Parti no"
                        value={l.lot}
                        onChange={(e) => edit(i, { lot: e.target.value })}
                        required
                      />
                    )}
                    <Input
                      label="Tür"
                      value={l.species}
                      onChange={(e) => edit(i, { species: e.target.value })}
                      required
                    />
                    <Input
                      label="Boy (m)"
                      value={l.length}
                      onChange={(e) => edit(i, { length: e.target.value })}
                      inputMode="decimal"
                      required
                    />
                  </>
                )}
                <Input
                  label="Miktar (m³)"
                  value={l.qty}
                  onChange={(e) => edit(i, { qty: e.target.value })}
                  inputMode="decimal"
                  required
                />
                {!receipt && (
                  <Input
                    label="Birim fiyat (₺/m³)"
                    value={l.price}
                    onChange={(e) => edit(i, { price: e.target.value })}
                    inputMode="decimal"
                    required
                  />
                )}
                <Button
                  icon="x"
                  disabled={lines.length === 1}
                  onClick={() => setLines(lines.filter((a) => a.id !== l.id))}
                >
                  Kaldır
                </Button>
              </div>
            ))}
          </Card>
        )}
        <div className="actions">
          <Button type="submit" variant="primary">
            Kaydet
          </Button>
          <LinkButton href={'#' + (x ? view(x) : path(k))}>Vazgeç</LinkButton>
        </div>
      </form>
    </>
  )
}

export default function Timber() {
  const {
    route: { key, action, id },
    get,
  } = useDemo()
  if (action === 'new') return <Edit type={Object.hasOwn(kinds, id) ? id : 'purchases'} />
  if (action === 'view' || action === 'edit') {
    const x = get(t, id)
    if (!x)
      return (
        <EmptyState
          title="Tomruk kaydı bulunamadı."
          action={<LinkButton href="#timber">Tomruk Takip</LinkButton>}
        />
      )
    return action === 'edit' ? <Edit type={x.kind!} record={x} /> : <Screen type={x.kind!} record={x} />
  }
  return (
    <Screen type={key !== t ? key.split('-')[1] : Object.hasOwn(names, action) ? action : 'stock'} />
  )
}
