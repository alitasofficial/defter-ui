import { useState } from 'react'
import { useDemo } from '../app/Demo'
import { Button, Card, EmptyState, Icon, Input, Modal, PageHeader } from '../components'
import { isDemoPath, pathFor } from '../domain/navigation'
import type { StatementLine } from '../domain/types'
import { amountSum, today } from '../domain/values'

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
      <form
        id="period-form"
        onSubmit={(e) => {
          e.preventDefault()
          change((c) => {
            c.period = { from, to }
          })
          close()
        }}
      >
        <div className="field-grid">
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
        </div>
        <p className="hint">Açılıştan itibaren görmek için başlangıcı boş bırakın.</p>
      </form>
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
      title={<a href={profit ? '#profit-and-loss-statement-list' : '#balance-sheet-list'}>{title}</a>}
      extra={<span className="money">{money(total)}</span>}
    >
      {lines.length > 0 && (
        <div className="sumlines">
          {lines.map(([name, value]) => (
            <a key={name} className="sumrow" href={'#transactions?account=' + encodeURIComponent(name)}>
              <span>{name}</span>
              <span className="money">{money(value)}</span>
            </a>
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
      <div className="quickbar">
        <span className="muted">
          {from ? fmt(from) + ' – ' + fmt(to) : 'Başlangıçtan ' + fmt(to) + ' tarihine kadar'}
        </span>
        <span className="muted">·</span>
        <a href="#transactions">
          <Icon name="list" size={14} />
          İşlemler
        </a>
      </div>
      <div className="summary-cols">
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
            extra={<a href={latest.length ? '#history' : '#transactions'}>Tümü →</a>}
          >
            {latest.length ? (
              latest.map((x, i) => (
                <a
                  key={i}
                  className="sumrow"
                  href={'#' + (x.path && isDemoPath(x.path) ? x.path : 'history')}
                >
                  <span>{x.text}</span>
                  <Icon name="chevron-right" size={13} />
                </a>
              ))
            ) : invoices.length ? (
              invoices.map((x) => (
                <a key={x.id} className="sumrow" href={'#' + pathFor('sales-invoices', x.id)}>
                  <span>
                    {x.ref} · {label('cariler', x.party)}
                  </span>
                  <span className="money">{money(x.amount)}</span>
                </a>
              ))
            ) : (
              <EmptyState title="Henüz kayıt yok" />
            )}
          </Card>
        </div>
      </div>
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
