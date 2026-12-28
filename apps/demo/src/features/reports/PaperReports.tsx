import { accountTable, demoUrl, pathFor } from '../../domain/navigation'
import {
  Badge,
  Button,
  Card,
  DateRange,
  EmptyState,
  Grid,
  Link,
  Select,
  Stack,
  StatCard,
  Table,
} from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import { open, status } from '../../domain/papers'
import { amountSum, shiftDay, today } from '../../domain/values'
import type { Fields, Row } from '../../domain/types'
import { ReportHeader } from './ReportHeader'

const intro: Fields = {
  'paper-portfolio': 'Eldeki ve tahsil için bankaya verilen belgeler.',
  'paper-calendar': 'Açık belgeler vade gününe göre gruplandı.',
  'paper-overdue': 'Bugünden önce vadesi dolan açık belgeler.',
  'paper-upcoming': 'Bugün ve izleyen 30 gün içinde vadesi dolan açık belgeler.',
  'paper-endorsed': 'Ciro tarihine göre tüm cirolar ve sonuçları. Her belge toplamda bir kez sayılır.',
  'paper-party':
    'Belgeler asıl cariye göre gruplandı. Cari filtresi ciro alıcılarını da kapsar. Tutarlar belgenin brüt değerini gösterir.',
}
const outcomes: Fields = {
  held: 'Ciro iptal edildi',
  paid: 'Ödendi',
  bounced: 'Karşılıksız',
  returned: 'İade edildi',
}
type RecordLine = { x: Row; events: { date: string; active: boolean; text: string }[] }
export default function PaperReports() {
  const {
    route: { key: k },
    label,
    rows,
    choices,
    fmt,
    money,
    num,
  } = useDemo()
  const portfolio = k === 'paper-portfolio',
    calendar = k === 'paper-calendar',
    late = k === 'paper-overdue',
    endorsed = k === 'paper-endorsed',
    byParty = k === 'paper-party',
    next = k === 'paper-upcoming'
  const both = !portfolio && !endorsed,
    history = byParty || endorsed,
    period = endorsed ? 'Ciro' : 'Vade'
  const day = today()
  const defaults = {
    from: next ? day : '',
    to: next ? shiftDay(day, 30) : late ? shiftDay(day, -1) : '',
    party: '',
    kind: '',
    direction: '',
  }
  const [f, set] = useState(defaults)
  const name = (id?: string) => label('cariler', id) || '—'
  const from = f.from || defaults.from,
    to = f.to || defaults.to
  const invalid = !!(
    (to && from > to) ||
    (defaults.from && from < defaults.from) ||
    (defaults.to && to > defaults.to)
  )
  const match = (date?: string) => date && date >= from && (!to || date <= to)
  const list: RecordLine[] = []
  for (const x of rows('papers')) {
    if (invalid || (f.kind && x.kind !== f.kind) || (f.direction && x.direction !== f.direction))
      continue
    if (!history && (!open(x) || (portfolio && x.status === 'sent'))) continue
    if (!endorsed && !match(x.due)) continue
    const events = history
      ? (x.events || []).flatMap((e, i) => {
          if (
            e.status !== 'endorsed' ||
            (endorsed && (!match(e.date) || (f.party && f.party !== x.party && f.party !== e.party)))
          )
            return []
          const after = x.events?.[i + 1]
          const outcome = after
            ? (outcomes[after.status] || 'Kapandı') + ' · ' + fmt(after.date)
            : 'Ciroda'
          return [{ ...e, active: !after, text: fmt(e.date) + ' · ' + name(e.party) + ' — ' + outcome }]
        })
      : []
    if (
      (f.party && x.party !== f.party && !events.some((e) => e.party === f.party)) ||
      (endorsed && !events.length)
    )
      continue
    list.push({ x, events })
  }
  list.sort((a, b) =>
    endorsed
      ? b.events.at(-1)!.date.localeCompare(a.events.at(-1)!.date)
      : String(a.x.due).localeCompare(String(b.x.due)) ||
        String(a.x.ref).localeCompare(String(b.x.ref), 'tr'),
  )
  const groups = new Map<string, RecordLine[]>(
    portfolio
      ? [
          ['held', []],
          ['bank', []],
        ]
      : [],
  )
  for (const r of list) {
    const id = (portfolio ? r.x.status : calendar ? r.x.due : byParty ? r.x.party : 'all') || ''
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id)!.push(r)
  }
  const heading = (id: string) =>
    portfolio
      ? id === 'held'
        ? 'Eldeki belgeler'
        : 'Bankadaki belgeler'
      : calendar
        ? fmt(id)
        : byParty
          ? name(id)
          : late
            ? 'Geciken belgeler'
            : endorsed
              ? 'Ciro geçmişi'
              : 'Yaklaşan vadeler'
  const total = (data: RecordLine[], d?: string) =>
    money(amountSum(data, (r) => (!d || r.x.direction === d ? r.x.amount : 0)))
  const summary = (text: string, data: RecordLine[]) => (
    <StatCard label={text + ' · ' + num(data.length, 0) + ' belge'} value={total(data)} />
  )
  const cols = [
    'Belge',
    'Vade',
    'Cari',
    'Durum',
    ...(history ? ['Ciro tarihi · Alıcı · Sonuç'] : []),
    ...(both ? ['Alınan', 'Verilen'] : ['Tutar']),
  ]
  const bank = (x: Row) =>
    (x.status === 'bank' && label(accountTable, x.events?.at(-1)?.bank)) || x.bankName
  const amounts = (x: Row) =>
    both ? ['in', 'out'].map((d) => (d === x.direction ? x.amount : undefined)) : [x.amount]
  const grid = [
    [
      'Belge no',
      'Tür',
      'İşlem tarihi',
      'Vade',
      'Cari',
      'Düzenleyen',
      'Banka',
      'Durum',
      ...cols.slice(4),
    ],
    ...list.map(({ x, events }) => [
      x.ref,
      x.kind,
      fmt(x.date),
      fmt(x.due),
      name(x.party),
      x.issuer,
      bank(x),
      status(x),
      ...(history ? [events.map((e) => e.text).join(' / ')] : []),
      ...amounts(x).map((n) => (n == null ? '' : num(n))),
    ]),
  ]
  function cells({ x, events }: RecordLine) {
    const days = (Date.parse(x.due || '') - Date.parse(day)) / 86400000
    const note = history
      ? ''
      : days < 0
        ? -days + ' gün gecikti'
        : days === 0
          ? 'Bugün'
          : days + ' gün kaldı'
    return [
      <>
        <Link href={demoUrl(pathFor('papers', x.id))}>{x.ref}</Link>
        <small className="small-text muted">
          {x.kind} · {fmt(x.date)}
        </small>
      </>,
      <>
        {fmt(x.due)}
        <small className={'small-text ' + (days < 0 ? 'red' : 'muted')}>{note}</small>
      </>,
      <>
        {name(x.party)}
        {x.issuer && x.issuer !== name(x.party) && (
          <small className="small-text muted">{x.issuer}</small>
        )}
      </>,
      <>
        <Badge>{status(x)}</Badge>
        <small className="small-text muted">{bank(x)}</small>
      </>,
      ...(history ? [events.length ? events.map((e, i) => <div key={i}>{e.text}</div>) : '—'] : []),
      ...amounts(x).map((n) => (n == null ? '—' : money(n))),
    ]
  }
  const sections = [...groups]
  if (byParty) sections.sort(([a], [b]) => name(a).localeCompare(name(b), 'tr'))
  return (
    <>
      <ReportHeader id={k} grid={grid} />
      <Card className="no-print">
        <Stack variant="filters">
          <DateRange
            labels={[period + ' başlangıcı', period + ' bitişi']}
            value={{ from: f.from, to: f.to }}
            onChange={(dates) => set({ ...f, ...dates })}
          />
          <Select
            label="Cari"
            options={choices('cariler', 'Tümü')}
            value={f.party}
            onChange={(e) => set({ ...f, party: e.target.value })}
          />
          <Select
            label="Tür"
            options={[['', 'Tümü'], 'Çek', 'Senet']}
            value={f.kind}
            onChange={(e) => set({ ...f, kind: e.target.value })}
          />
          {both && (
            <Select
              label="Yön"
              options={[
                ['', 'Tümü'],
                ['in', 'Alınan'],
                ['out', 'Verilen'],
              ]}
              value={f.direction}
              onChange={(e) => set({ ...f, direction: e.target.value })}
            />
          )}
          <Button onClick={() => set(defaults)}>Temizle</Button>
        </Stack>
      </Card>
      <p className="hint">
        {intro[k]}{' '}
        {from || to
          ? period + ' · ' + (from ? fmt(from) : 'Başlangıç') + ' – ' + (to ? fmt(to) : 'Son')
          : ''}
      </p>
      {invalid ? (
        <EmptyState title="Tarih aralığını kontrol edin." />
      ) : (
        <>
          <Grid variant="stats">
            {summary(
              'Alınan',
              list.filter((l) => l.x.direction === 'in'),
            )}
            {both ? (
              summary(
                'Verilen',
                list.filter((l) => l.x.direction === 'out'),
              )
            ) : portfolio ? (
              <>
                {summary('Elde', groups.get('held')!)}
                {summary('Bankada', groups.get('bank')!)}
              </>
            ) : (
              summary(
                'Hâlen ciroda',
                list.filter((r) => r.events.some((e) => e.active)),
              )
            )}
          </Grid>
          {sections.length ? (
            sections.map(([id, data]) => {
              const sums = both ? [total(data, 'in'), total(data, 'out')] : [total(data)]
              return (
                <Card
                  key={id}
                  title={heading(id)}
                  extra={<span>{num(data.length, 0)} belge</span>}
                  padded={false}
                >
                  <Table
                    label={heading(id)}
                    headers={cols}
                    rows={data.map(cells)}
                    numeric={sums.map((_, i) => cols.length - i - 1)}
                    totals={
                      data.length
                        ? ['Toplam', ...Array(cols.length - 1 - sums.length).fill(''), ...sums]
                        : undefined
                    }
                  />
                </Card>
              )
            })
          ) : (
            <EmptyState title="Bu filtrelere uygun belge yok." />
          )}
        </>
      )}
    </>
  )
}
