import { ledgerColumns } from './ledgerColumns'
import { useState } from 'react'
import { useDemo, useTableView } from '../app/Demo'
import { accountTable, invoices, single, pathFor } from '../domain/navigation'
import { amountSum, rowTotal } from '../domain/values'
import { movements, type Movement } from '../domain/movements'
import type { Row } from '../domain/types'
import {
  Button,
  Card,
  DataTable,
  Dropdown,
  InfoGrid,
  LinkButton,
  StatCard,
  Tabs,
  type Column,
} from '../components'

export function Activity({ row: x, party = false }: { row: Row; party?: boolean }) {
  const m = useDemo()
  const { fmt, money } = m
  const view = useTableView(party ? 'cari-hareketleri' : 'banka-hareketleri', x.id)
  const { entries, carry } = movements(m, party ? 'cariler' : accountTable, x.id, !party)
  const kinds = Array.from(new Set(entries.map((e) => e.kind))).sort((a, b) => a.localeCompare(b, 'tr'))
  const columns: Column<Movement>[] = [
    { label: 'Tarih', get: (x) => x.date, render: (x) => fmt(x.date), nowrap: true },
    { label: 'Tür', get: (x) => x.kind },
    { label: 'Belge', get: (x) => x.ref, link: true },
    { label: 'Açıklama', get: (x) => x.description },
    ...ledgerColumns<Movement>(m, (x) => x, carry),
  ]
  return (
    <DataTable
      label="Hesap Hareketleri"
      {...view}
      columns={columns}
      rows={entries}
      rowKey={(r) => r.id}
      rowHref={(r) => '#' + r.path}
      search={(e) => [e.side, fmt(e.date), money(rowTotal(e.row))].join(' ')}
      date={(x) => x.date}
      openingLabel={(from) => (carry(from) ? (from ? 'Devreden Bakiye' : 'Açılış Bakiyesi') : '')}
      summaryLabel="Dönem Toplamı"
      exportTotals
      filters={[
        {
          key: 'kind',
          label: 'İşlem türü',
          options: [['', 'Tümü'], ...kinds],
          match: (x, v) => x.kind === v,
        },
        {
          key: 'side',
          label: party ? 'Yön' : 'Bakiyeye etkisi',
          options: party
            ? [['', 'Tümü'], 'Borç', 'Alacak']
            : [
                ['', 'Tümü'],
                ['posted', 'Yalnız hesap hareketleri'],
                'Borç',
                'Alacak',
                ['other', 'Bakiyeyi etkilemeyenler'],
              ],
          match: (x, v) => (v === 'posted' ? !!x.side : v === 'other' ? !x.side : x.side === v),
        },
      ]}
    />
  )
}

export function Contact({ row: x }: { row: Row }) {
  const { route, books, rows, fx, money, balance, num, go } = useDemo()
  const [tab, setTab] = useState(route.query.get('tab') === 'details' ? 'details' : 'activity')
  const invoiceTotal = (table: string) =>
    money(
      amountSum(
        rows(table).filter((r) => r.party === x.id),
        (r) => r.amount,
      ),
    )
  const curr = fx.code(x.id)
  const note = x.internalNote || x.note
  return (
    <>
      <div className="cards">
        <StatCard label="Cari bakiyesi" value={balance(books.party(x.id))} />
        <StatCard label="Satış faturaları" value={invoiceTotal(invoices[0])} />
        <StatCard label="Satın alma faturaları" value={invoiceTotal(invoices[1])} />
        {curr !== 'TRY' && (
          <StatCard
            label="Döviz bakiyesi"
            href="#fx-balances"
            value={fx.balanceText(fx.native(x.id), curr)}
          />
        )}
      </div>
      <div className="between bordered-tabs detail-navigation">
        <Tabs
          label="Cari görünümü"
          value={tab}
          onChange={(next) => {
            setTab(next)
            history.replaceState(
              null,
              '',
              '#' + pathFor('cariler', x.id) + (next === 'details' ? '?tab=details' : ''),
            )
          }}
          items={[
            { value: 'details', label: 'Cari Detayları' },
            { value: 'activity', label: 'Hesap Hareketleri' },
          ]}
        />
        <div className="actions">
          {[...invoices, 'receipts', 'payments'].map((k) => (
            <Button key={k} icon="plus" onClick={() => go(k + '/new', { party: x.id })}>
              {single(k)}
            </Button>
          ))}
          <Dropdown
            label="Diğer işlemler"
            items={[
              {
                label: 'Manuel cari hareketi',
                icon: 'plus',
                href: '#party-movements/new?party=' + x.id,
              },
              { label: 'Yeni mahsup', icon: 'plus', href: '#contact-moves/new?party=' + x.id },
              { label: 'Yeni virman', icon: 'plus', href: '#contact-moves/virman?party=' + x.id },
              { label: 'Döviz bakiyeleri', icon: 'coins', href: '#fx-balances' },
            ]}
          />
          <LinkButton icon="book-open" href={'#contact-statement?party=' + x.id}>
            Cari ekstresi
          </LinkButton>
        </div>
      </div>
      <section hidden={tab !== 'details'}>
        <div className="contact-grid">
          <Card title="Cari bilgileri">
            <InfoGrid
              items={[
                ['Ad / Unvan', x.name],
                ['Kısa ad', x.alias || '—'],
                ['Kod', x.code || '—'],
                ['Grup', x.group || '—'],
                ['Vergi no', x.taxNumber || '—'],
              ]}
            />
          </Card>
          <Card title="İletişim ve adresler">
            <InfoGrid
              items={[
                ['Telefon', x.phone || '—'],
                ['E-posta', x.email || '—'],
                ['Fatura adresi', x.billing || '—'],
                ['Sevk adresi', x.shipping || '—'],
              ]}
            />
          </Card>
          <Card title="Hesap bilgileri">
            <InfoGrid
              items={[
                ['Para birimi', curr],
                ['Açılış bakiyesi', balance(x.opening || 0)],
                ['Kredi limiti', x.limit ? money(x.limit) : '—'],
                ['Dövizli açılış', curr !== 'TRY' && fx.balanceText(x.foreignOpening || 0, curr)],
                ['Açılış kuru', curr !== 'TRY' && num(x.openingRate, 4)],
                ['IBAN', x.iban],
              ]}
            />
          </Card>
        </div>
        {note && (
          <Card className="no-print text-block" title="İç not">
            {note}
          </Card>
        )}
      </section>
      <section hidden={tab !== 'activity'}>
        <Activity party row={x} />
      </section>
    </>
  )
}
