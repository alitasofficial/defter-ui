import { demoUrl, isDemoPath, pathFor } from '../../domain/navigation'
import {
  Button,
  Card,
  EmptyState,
  Form,
  Grid,
  Icon,
  Input,
  Link,
  Modal,
  PageHeader,
  Stack,
} from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import type { StatementLine } from '../../domain/types'
import { amountSum, today } from '../../domain/values'

function Period({ close }: { close: () => void }) {
  const { company, change } = useDemo()
  const [from, setFrom] = useState(company.period?.from || '')
  const [to, setTo] = useState(company.period?.to || today())
  return (
    <Modal
      open
      title="Özet dönemi"
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button variant="primary" type="submit" form="period-form">
            Uygula
          </Button>
        </>
      }
    >
      <Form
        id="period-form"
        onSubmit={(e) => {
          e.preventDefault()
          change((c) => {
            c.period = { from, to }
          })
          close()
        }}
      >
        <Grid variant="fields">
          <Input label="Başlangıç" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input
            label="Bitiş"
            type="date"
            required
            min={from}
            value={to}
            error={to && from > to ? 'Bitiş başlangıçtan önce olamaz.' : ''}
            onChange={(e) => setTo(e.target.value)}
          />
        </Grid>
        <p className="hint">Açılıştan itibaren görmek için başlangıcı boş bırakın.</p>
      </Form>
    </Modal>
  )
}

function Section({
  title,
  lines = [],
  profit = false,
  total = amountSum(lines, (x) => x[1]),
}: {
  title: string
  lines?: StatementLine[]
  profit?: boolean
  total?: number
}) {
  const { money } = useDemo()
  return (
    <Card
      className="sumblock"
      padded={false}
      title={
        <Link href={profit ? '/reports/profit-and-loss-statement-list' : '/reports/balance-sheet-list'}>
          {title}
        </Link>
      }
      extra={<span className="money">{money(total)}</span>}
    >
      {lines.length > 0 && (
        <div className="sumlines">
          {lines.map(([name, value]) => (
            <Link
              key={name}
              className="sumrow"
              href={'/transactions?account=' + encodeURIComponent(name)}
            >
              <span>{name}</span>
              <span className="money">{money(value)}</span>
            </Link>
          ))}
        </div>
      )}
    </Card>
  )
}
export default function Summary() {
  const { company, route, go, books, fmt, money, rows, label } = useDemo()
  const [period, setPeriod] = useState(route.action === 'period')
  const { from = '', to = today() } = company.period || {}
  const s = books.summary(from, to)
  const latest = company.history.slice(0, 4)
  const invoices = rows('sales-invoices').slice(0, 3)
  return (
    <>
      <PageHeader
        title="Özet"
        actions={
          <>
            <Button icon="calendar-days" onClick={() => setPeriod(true)}>
              Düzenle
            </Button>
            <Button icon="printer" onClick={() => window.print()}>
              Yazdır
            </Button>
          </>
        }
      />
      <Stack variant="toolbar">
        <span className="muted">
          {from ? fmt(from) + ' – ' + fmt(to) : 'Başlangıçtan ' + fmt(to) + ' tarihine kadar'}
        </span>
        <span className="muted">·</span>
        <Link href="/transactions">
          <Icon name="list" size={14} />
          İşlemler
        </Link>
      </Stack>
      <Grid variant="summary">
        <div>
          <h2>Bilanço</h2>
          <Section title="Varlıklar" lines={s.assets} />
          <Section title="Yükümlülükler" lines={s.liabilities} />
          <Section title="Öz Kaynak" lines={s.equity} />
        </div>
        <div>
          <h2>Kâr ve Zarar Tablosu</h2>
          <Section title="Gelirler" lines={s.income} profit />
          <Section title="Giderler" lines={s.expenses} profit />
          <Section title={s.profit >= 0 ? 'Net kâr' : 'Net zarar'} profit total={s.profit} />
          <Card
            title="Son işlemler"
            padded={false}
            extra={<Link href={latest.length ? '/history' : '/transactions'}>Tümü →</Link>}
          >
            {latest.length ? (
              latest.map((x, i) => (
                <Link
                  key={i}
                  className="sumrow"
                  href={demoUrl(x.path && isDemoPath(x.path) ? x.path : 'history')}
                >
                  <span>{x.text}</span>
                  <Icon name="chevron-right" size={13} />
                </Link>
              ))
            ) : invoices.length ? (
              invoices.map((x) => (
                <Link key={x.id} className="sumrow" href={demoUrl(pathFor('sales-invoices', x.id))}>
                  <span>
                    {x.ref} · {label('cariler', x.party)}
                  </span>
                  <span className="money">{money(x.amount)}</span>
                </Link>
              ))
            ) : (
              <EmptyState title="Henüz kayıt yok" />
            )}
          </Card>
        </div>
      </Grid>
      {period && (
        <Period
          close={() => {
            setPeriod(false)
            if (route.action === 'period') go('summary-view', undefined, true)
          }}
        />
      )}
    </>
  )
}
