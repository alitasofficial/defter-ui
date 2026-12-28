import { demoUrl, pathFor } from '../../domain/navigation'
import {
  Button,
  Card,
  DateRange,
  EmptyState,
  Grid,
  Input,
  Link,
  LinkButton,
  Select,
  Stack,
  StatCard,
  Table,
} from '@defter/ui'
import { useState } from 'react'
import DemoLink from '../../app/DemoLink'
import { useDemo } from '../../app/Demo'
import { amountSum, caption, today } from '../../domain/values'
import { movements } from '../../domain/movements'
import { ReportHeader } from './ReportHeader'

export function Statement() {
  const m = useDemo()
  const {
    route: { key, query },
    get,
    company,
    choices,
    fmt,
    money,
    num,
  } = m
  const [filters, setFilters] = useState({
    party: query.get('party') || m.rows('cariler')[0]?.id || '',
    from: query.get('from') || '',
    to: query.get('to') || '',
  })
  function update(next: Partial<typeof filters>) {
    const value = { ...filters, ...next }
    setFilters(value)
    const params = new URLSearchParams(Object.entries(value).filter(([, v]) => !!v))
    m.go(key + '?' + params, undefined, true)
  }
  const { party, from, to } = filters
  const invalid = !!to && from > to
  const contact = get('cariler', party)
  const { entries, carry } = movements(m, 'cariler', party)
  const list = entries.filter((r) => (!from || r.date >= from) && (!to || r.date <= to))
  const opening = carry(from)
  const debit = list.reduce((s, r) => s + Math.max(r.value, 0), 0)
  const credit = list.reduce((s, r) => s + Math.max(-r.value, 0), 0)
  const closing = opening + debit - credit
  const name = caption(contact)
  const range =
    from || to ? (from ? fmt(from) : 'Açılış') + ' – ' + (to ? fmt(to) : 'Son hareket') : 'Tüm tarihler'
  const dir = (n: number) => (n > 0 ? 'Alacağımız' : n < 0 ? 'Borcumuz' : 'Kapalı')
  const cash = (n: number) => money(Math.abs(n) / 100)
  const carryLabel = from ? 'Devreden bakiye' : 'Açılış bakiyesi'
  const head = ['Tarih', 'İşlem', 'Referans', 'Açıklama', 'Borç', 'Alacak', 'Bakiye', 'Yön']
  const data = list.map((x) => [
    fmt(x.date),
    x.kind,
    x.ref,
    x.description,
    x.value > 0 ? num(x.value / 100) : '',
    x.value < 0 ? num(-x.value / 100) : '',
    num(x.balance / 100),
    dir(x.balance),
  ])
  const grid = [
    ['Cari', 'Dönem', ...head],
    ...[
      ['', carryLabel, '', '', '', '', num(opening / 100), dir(opening)],
      ...data,
      [
        '',
        'Dönem toplamı',
        '',
        '',
        num(debit / 100),
        num(credit / 100),
        num(closing / 100),
        dir(closing),
      ],
    ].map((r) => [name, range, ...r]),
  ]
  return (
    <>
      <ReportHeader id={key} grid={contact && !invalid ? grid : []} />
      <Card className="no-print">
        <Stack variant="filters">
          <Select
            label="Cari"
            value={party}
            onChange={(e) => update({ party: e.target.value })}
            options={choices('cariler')}
            required
          />
          <DateRange value={{ from, to }} onChange={update} />
          <Button onClick={() => update({ from: '', to: '' })}>Tüm tarihler</Button>
        </Stack>
      </Card>
      {!contact || invalid ? (
        <EmptyState title={invalid ? 'Tarih aralığını kontrol edin.' : 'Ekstre için bir cari seçin.'} />
      ) : (
        <>
          <Grid variant="stats">
            <StatCard label={'Açılış · ' + dir(opening)} value={cash(opening)} />
            <StatCard label="Borç toplamı" value={cash(debit)} />
            <StatCard label="Alacak toplamı" value={cash(credit)} />
            <StatCard label={'Kapanış · ' + dir(closing)} value={cash(closing)} />
          </Grid>
          <Card
            title={<Link href={demoUrl(pathFor('cariler', party))}>{name}</Link>}
            extra={<span>{range}</span>}
            padded={false}
            footer={
              closing
                ? 'Borçlu ' +
                  (closing > 0 ? contact.name : company.name) +
                  ' · Alacaklı ' +
                  (closing > 0 ? company.name : contact.name)
                : 'Hesap kapalı.'
            }
          >
            <Table
              label="Cari ekstresi"
              headers={['Tarih', 'Referans / İşlem', 'Açıklama', 'Borç', 'Alacak', 'Bakiye']}
              numeric={[3, 4, 5]}
              rows={[
                ['', <strong>{carryLabel}</strong>, '', '', '', num(opening / 100)],
                ...data.map(([date, kind, ref, note, dr, cr, balance], i) => [
                  date,
                  <>
                    <DemoLink path={list[i].path}>{ref}</DemoLink>
                    <span className="small-text muted">{kind}</span>
                  </>,
                  note,
                  dr || '–',
                  cr || '–',
                  balance,
                ]),
              ]}
              totals={[
                'Toplam',
                num(list.length, 0) + ' hareket',
                '',
                num(debit / 100),
                num(credit / 100),
                num(closing / 100),
              ]}
            />
          </Card>
        </>
      )}
    </>
  )
}

export function FxBalances() {
  const {
    route: { key },
    fx,
    books,
    balance,
    rows,
  } = useDemo()
  const [date, setDate] = useState(today())
  const [code, setCode] = useState('')
  const groups = fx.codes
    .filter((c) => !code || c === code)
    .map((c) => ({
      c,
      data: rows('cariler')
        .filter((p) => fx.code(p.id) === c)
        .map((p) => {
          const v = fx.native(p.id, date || today())
          return {
            p,
            debit: Math.max(0, v),
            credit: Math.max(0, -v),
            tl: books.party(p.id, date || today()),
          }
        }),
    }))
    .filter((g) => g.data.length)
  const heads = ['Cari', 'Alacağımız', 'Borcumuz', 'TL defter bakiyesi']
  const grid = [
    ['Döviz', ...heads],
    ...groups.flatMap(({ c, data }) => data.map((x) => [c, x.p.name, x.debit, x.credit, x.tl])),
  ]
  return (
    <>
      <ReportHeader id={key} grid={grid} />
      <Card className="no-print">
        <Stack variant="filters">
          <Input label="Tarih" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Select
            label="Para birimi"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            options={[['', 'Tümü'], ...fx.codes]}
          />
          <LinkButton href="/settings/web-service-for-exchange-rates-form" icon="coins">
            Örnek kur
          </LinkButton>
        </Stack>
      </Card>
      {groups.length ? (
        groups.map(({ c, data }) => (
          <Card key={c} title={c} padded={false}>
            <Table
              label={c}
              headers={heads}
              rows={data.map((x) => [
                <Link href={demoUrl(pathFor('cariler', x.p.id))}>{x.p.name}</Link>,
                fx.show(x.debit, c),
                fx.show(x.credit, c),
                balance(x.tl),
              ])}
              numeric={[1, 2, 3]}
              totals={[
                'Toplam',
                fx.show(
                  amountSum(data, (x) => x.debit),
                  c,
                ),
                fx.show(
                  amountSum(data, (x) => x.credit),
                  c,
                ),
                balance(amountSum(data, (x) => x.tl)),
              ]}
            />
          </Card>
        ))
      ) : (
        <EmptyState title="Bu para biriminde cari yok." />
      )}
    </>
  )
}
