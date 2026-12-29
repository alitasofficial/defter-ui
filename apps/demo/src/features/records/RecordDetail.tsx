import {
  accountTable,
  demoUrl,
  invoices,
  itemTable,
  master,
  pathFor,
  single,
  tableKeys,
  title,
} from '../../domain/navigation'
import {
  Badge,
  Button,
  Card,
  Dropdown,
  Grid,
  InfoGrid,
  LinkButton,
  PageHeader,
  Stack,
  StatCard,
  Table,
  type MenuItem,
} from '@defter/ui'
import { BalancePreview } from '../operations/ContactMoves'
import { useState, type ReactNode } from 'react'
import DemoLink from '../../app/DemoLink'
import { useDemo } from '../../app/Demo'
import { amountSum, calc, rowTotal } from '../../domain/values'
import { moveKind } from '../../domain/moves'
import type { Row } from '../../domain/types'
import { Activity, Contact } from './Activity'
import { receiptForInvoice, duplicate } from './actions'
import { tone } from './columns'
import { PriceDialog } from './DetailDialogs'

type Props = { table: string; row: Row }
function Stats({ table: t, row: x }: Props) {
  const { books, unitPrice, money } = useDemo()
  let pairs: [string, string][] = []
  if (t === itemTable)
    pairs = [
      ['Stok', x.kind === 'service' ? 'Hizmet' : books.quantity(books.stock(x.id)) + ' ' + x.unit],
      ['Satış fiyatı', unitPrice(x.price)],
      ['KDV', '%' + books.quantity(x.tax)],
    ]
  else if (t === accountTable)
    pairs = [
      ['Güncel bakiye', money(books.bank(x.id))],
      ['Açılış', money(x.opening)],
    ]
  else if (invoices.includes(t)) {
    const open = books.open(t, x)
    pairs = [
      ['Toplam', money(x.amount)],
      ['Ödenen', money((x.amount || 0) - open)],
      ['Kalan', money(open)],
    ]
  } else if (x.amount != null) pairs = [['Tutar', money(x.amount)]]
  if (!pairs.length) return null
  return (
    <Grid variant="stats">
      {pairs.map(([k, v]) => (
        <StatCard key={k} label={k} value={v} />
      ))}
    </Grid>
  )
}

function Details({ table: t, row: x }: Props) {
  const { company, label, get, fx, state, books, unitPrice, money, fmt } = useDemo()
  const document = x.documentTitle || (t === 'contact-moves' ? moveKind(x) : single(t))
  const status = state(t, x)
  function linked(k: string, id?: string) {
    const target = get(k, id)
    return target ? <DemoLink path={pathFor(k, target.id)}>{label(k, id)}</DemoLink> : null
  }
  const items: [string, ReactNode][] = [
    ['Belge', document],
    ['Referans', x.ref],
    ['Tarih', x.date && fmt(x.date)],
    ['Vade', x.due && fmt(x.due)],
    ['Kod', x.code],
    ['Kısa ad', x.alias],
    ['Vergi no', x.taxNumber],
    ['IBAN', x.iban],
    ['Grup', x.group],
    ['Para birimi', x.currency],
    [
      'Döviz tutarı',
      x.currency &&
        x.currency !== 'TRY' &&
        x.foreignAmount != null &&
        fx.show(x.foreignAmount, x.currency),
    ],
    [
      t === 'receipts' ? 'Kur (' + x.currency + ')' : 'Kur',
      !!x.rate &&
        x.currency !== 'TRY' &&
        (t === 'receipts' ? unitPrice(x.rate) : books.quantity(x.rate)),
    ],
    [
      'Kur (' + x.targetCurrency + ')',
      t === 'receipts' && x.targetCurrency !== 'TRY' && !!x.targetRate && unitPrice(x.targetRate),
    ],
    [
      t === 'receipts' ? 'Cariye işlenen' : 'Hedef tutarı',
      x.targetCurrency && fx.show(x.targetAmount, x.targetCurrency),
    ],
    [
      'Faturaya işlenen',
      t === 'receipts' && x.invoice && x.applied != null && x.applied !== x.amount && money(x.applied),
    ],
    ['Tür', x.kind ? (x.kind === 'service' ? 'Hizmet' : 'Ürün') : x.type],
    ['Durum', t === itemTable && (x.active === 'no' ? 'Pasif' : 'Aktif')],
    ['Genel iskonto', !!x.globalDiscount && '%' + books.quantity(x.globalDiscount)],
    ['Ödeme koşulları', x.paymentTerms],
    ['Teslim koşulları', x.deliveryTerms],
    ['Genel şartlar', x.generalTerms],
    ['Yöntem', x.method],
    ['Cari', linked('cariler', x.party) || x.other || x.otherName || x.contact],
    ['Hedef cari', linked('cariler', x.toParty)],
    ['Hesap', linked(accountTable, x.bank)],
    ['Alıcı hesap', linked(accountTable, x.toBank)],
    ['Bağlı fatura', linked(invoices[0], x.invoice)],
    ['Personel', linked('employees', x.employee)],
    ['Proje', linked('projects', x.project)],
    ['E-posta', x.email],
    ['Telefon', x.phone],
    ['Fatura adresi', x.billing],
    ['Sevk adresi', x.shipping],
    ['Birim', x.unit],
    ['Ürün', linked(itemTable, x.item)],
    ['Miktar', x.qty],
    ['Birim maliyeti', x.cost != null && unitPrice(x.cost)],
    ['Fiyat', x.price != null && unitPrice(x.price)],
    ['Açılış', x.opening != null && (t === itemTable ? books.quantity(x.opening) : money(x.opening))],
    ['Açıklama', x.description],
  ]
  return (
    <Card
      title={company.name + ' · ' + document}
      extra={!master.includes(t) && <Badge tone={tone(status)}>{status}</Badge>}
    >
      <InfoGrid items={items} />
    </Card>
  )
}

function Lines({ table: t, row: x }: Props) {
  const { label, fx, money, books, unitPrice, quantities } = useDemo()
  const lines = x.lines || [],
    journal = t === 'journal-entries'
  if (!lines.length) return null
  const headers = journal
    ? ['Hesap', 'Açıklama', 'Borç', 'Alacak']
    : ['Ürün', 'Açıklama', 'Miktar', 'Birim fiyat', 'İndirim', 'KDV', 'Tutar']
  const cells = lines.map((l) =>
    journal
      ? [l.account, <span className="text-block">{l.description}</span>, money(l.debit), money(l.credit)]
      : [
          label(itemTable, l.item),
          <span className="text-block">{l.description}</span>,
          books.quantity(l.qty) + ' ' + l.unit,
          unitPrice(l.price, x.currency),
          '%' + books.quantity(l.discount),
          '%' + books.quantity(l.tax),
          fx.show(calc([l], x.globalDiscount).amount, x.currency),
        ],
  )
  const totals = journal
    ? ['Toplam', '', money(amountSum(lines, (l) => l.debit)), money(amountSum(lines, (l) => l.credit))]
    : [
        'Toplam',
        '',
        quantities(
          lines,
          (l) => l.qty,
          (l) => l.unit,
        ),
        '',
        '',
        '',
        fx.show(x.foreignAmount ?? x.amount, x.currency),
      ]
  return (
    <Card
      title="Satırlar"
      padded={false}
      footer={
        !journal ? (
          <>
            <span>Ara toplam {money(x.net)}</span>
            <span>KDV {money(x.tax)}</span>
          </>
        ) : null
      }
    >
      <Table
        label="Satırlar"
        headers={headers}
        rows={cells}
        numeric={journal ? [2, 3] : [2, 3, 4, 5, 6]}
        totals={totals}
      />
    </Card>
  )
}
function Links({ table: t, row: x }: Props) {
  const { references, get, money, fmt } = useDemo()
  const links = references(t, x.id).filter(([k]) => !x.paperIds || k !== 'papers')
  if (x.source && x.sourceTable && tableKeys.includes(x.sourceTable)) {
    const origin = get(x.sourceTable, x.source)
    if (origin) links.push([x.sourceTable, origin])
  }
  if (!links.length) return null
  links.sort((a, b) => (b[1].date || '').localeCompare(a[1].date || ''))
  const kinds = [...new Set(links.map(([k]) => k))]
  const totals = kinds
    .map(
      (k) =>
        (kinds.length > 1 ? title(k) + ' · ' : '') +
        money(
          amountSum(
            links.filter(([n]) => n === k),
            ([, r]) => r.freight ?? rowTotal(r),
          ),
        ),
    )
    .join('\n')
  return (
    <Card title={'Bağlı işlemler · ' + links.length} padded={false}>
      <Table
        label="Bağlı işlemler"
        headers={['Tarih', 'Tür', 'Belge', 'Açıklama', 'Tutar']}
        numeric={[4]}
        rows={links.map(([k, r]) => [
          fmt(r.date),
          k === 'contact-moves' ? moveKind(r) : single(k),
          <DemoLink path={pathFor(k, r.id)}>{r.ref || r.name}</DemoLink>,
          r.description,
          money(r.freight ?? rowTotal(r)),
        ])}
        totals={[kinds.length > 1 ? 'Tür bazında toplam' : 'Toplam', '', '', '', totals]}
      />
    </Card>
  )
}
export default function RecordDetail({ table: t, row: x }: Props) {
  const m = useDemo()
  const { go, remove, books, rows, label } = m
  const [showPrices, setShowPrices] = useState(false)
  const immutable = !!x.paperIds
  const contact = t === 'cariler',
    account = t === accountTable,
    item = t === itemTable
  const expense = rows('expenses').find((r) => r.sourceTable === t && r.source === x.id)
  const editHref = !immutable && !expense ? demoUrl(t + '/edit/' + x.id) : undefined
  const other: MenuItem[] = []
  if (contact && editHref) other.push({ label: 'Düzenle', icon: 'pencil', href: editHref })
  if (!immutable && t !== 'contact-moves')
    other.push({ label: 'Çoğalt', icon: 'copy', action: () => go(t + '/new', duplicate(t, x, m)) })
  if (contact)
    other.push(
      { label: 'Yeni mahsup', icon: 'plus', href: '/contact-moves/new?party=' + x.id, divider: true },
      { label: 'Yeni virman', icon: 'plus', href: '/contact-moves/virman?party=' + x.id },
    )
  if (contact || x.party)
    other.push({
      label: 'Cari ekstresi',
      icon: 'book-open',
      href: '/reports/contact-statement?party=' + (contact ? x.id : x.party),
    })
  if (contact) other.push({ label: 'Döviz bakiyeleri', icon: 'coins', href: '/reports/fx-balances' })
  if (item) other.push({ label: 'Son fiyatlar', icon: 'history', action: () => setShowPrices(true) })
  if (!immutable)
    other.push({
      label: 'Sil',
      icon: 'trash-2',
      danger: true,
      divider: other.length > 0,
      action: () => remove(t, [x], true),
    })
  function createInvoice() {
    if (contact) return go('sales-invoices/new', { party: x.id })
    go('sales-invoices/new', {
      lines: [
        {
          item: x.id,
          description: x.name,
          qty: 1,
          unit: x.unit,
          price: x.price,
          tax: x.tax,
          discount: 0,
        },
      ],
    })
  }
  const tools = (
    <>
      {(contact || account) && (
        <Button
          variant="primary"
          icon="plus"
          onClick={() => go('receipts/new', contact ? { party: x.id } : { bank: x.id })}
        >
          {single('receipts')}
        </Button>
      )}
      {(contact || item) && (
        <Button variant={item ? 'primary' : 'default'} icon="plus" onClick={createInvoice}>
          {single('sales-invoices')}
        </Button>
      )}
      {item && x.kind !== 'service' && (
        <LinkButton icon="list" href={'/reports/stock-ledger?item=' + x.id}>
          Stok hareketleri
        </LinkButton>
      )}
      {t === 'sales-invoices' && books.open(t, x) > 0 && (
        <Button
          variant="primary"
          icon="arrow-right"
          onClick={() => go('receipts/new', receiptForInvoice(x, m))}
        >
          Tahsil et
        </Button>
      )}
      {!contact && editHref && (
        <LinkButton icon="pencil" href={editHref}>
          Düzenle
        </LinkButton>
      )}
      {!!other.length && <Dropdown label="Diğer işlemler" items={other} />}
    </>
  )
  const footer = rows(t.replace(/s$/, '') + '-footers')
  return (
    <>
      <PageHeader title={x.name || x.ref || single(t)} actions={tools} />
      {showPrices && <PriceDialog row={x} close={() => setShowPrices(false)} />}
      {contact ? (
        <Contact row={x} />
      ) : (
        <>
          <Stats table={t} row={x} />
          <Details table={t} row={x} />
          {t === 'contact-moves' && <BalancePreview row={x} saved />}
          {(x.internalNote || x.note) && (
            <p className="hint text-block no-print">İç not · {x.internalNote || x.note}</p>
          )}
          {!!x.footerNote && <p className="text-block mb">{String(x.footerNote)}</p>}
          {x.showBanks && (
            <Card title="Banka hesapları">
              {rows(accountTable)
                .filter((r) => r.type === 'Banka')
                .map((r) => (
                  <p key={r.id}>
                    {r.name} {r.iban}
                  </p>
                ))}
            </Card>
          )}
          {!!x.paperIds?.length && (
            <Stack variant="actions" className="mb">
              {x.paperIds.map((k) => (
                <LinkButton key={k} href={demoUrl(pathFor('papers', k))} icon="receipt-text">
                  {label('papers', k)}
                </LinkButton>
              ))}
            </Stack>
          )}
          <Lines table={t} row={x} />
          {account ? <Activity row={x} /> : <Links table={t} row={x} />}
          {footer.length > 0 && (
            <p className="hint">{footer.map((a) => a.description || a.name).join(' · ')}</p>
          )}
        </>
      )}
    </>
  )
}
