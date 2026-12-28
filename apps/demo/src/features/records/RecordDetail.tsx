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
  Grid,
  InfoGrid,
  LinkButton,
  PageHeader,
  Stack,
  StatCard,
  Table,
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
import { MailDialog, PriceDialog } from './DetailDialogs'

type Props = { table: string; row: Row }
function Stats({ table: t, row: x }: Props) {
  const { books, num, money } = useDemo()
  let pairs: [string, string][] = []
  if (t === itemTable)
    pairs = [
      ['Stok', x.kind === 'service' ? 'Hizmet' : num(books.stock(x.id), 3) + ' ' + x.unit],
      ['Satış fiyatı', money(x.price)],
      ['KDV', '%' + num(x.tax, 0)],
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
  const { company, label, get, fx, state, num, money, fmt } = useDemo()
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
    ['Kur', !!x.rate && x.currency !== 'TRY' && num(x.rate, 4)],
    ['Hedef tutarı', x.targetCurrency && fx.show(x.targetAmount, x.targetCurrency)],
    ['Tür', x.kind ? (x.kind === 'service' ? 'Hizmet' : 'Ürün') : x.type],
    ['Durum', t === itemTable && (x.active === 'no' ? 'Pasif' : 'Aktif')],
    ['Genel iskonto', !!x.globalDiscount && '%' + num(x.globalDiscount)],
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
    ['Birim maliyeti', x.cost != null && money(x.cost)],
    ['Fiyat', x.price != null && money(x.price)],
    ['Açılış', x.opening != null && (t === itemTable ? num(x.opening, 3) : money(x.opening))],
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
  const { label, fx, money, num, quantities } = useDemo()
  const lines = x.lines || [],
    journal = t === 'journal-entries'
  if (!lines.length) return null
  const headers = journal
    ? ['Hesap', 'Açıklama', 'Borç', 'Alacak']
    : ['Ürün', 'Açıklama', 'Miktar', 'Birim fiyat', 'İndirim', 'KDV', 'Tutar']
  const cells = lines.map((l) =>
    journal
      ? [l.account, l.description, money(l.debit), money(l.credit)]
      : [
          label(itemTable, l.item),
          l.description,
          num(l.qty, 3) + ' ' + l.unit,
          fx.show(l.price, x.currency),
          '%' + num(l.discount, 1),
          '%' + num(l.tax, 0),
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
  const [dialog, setDialog] = useState('')
  const dialogs = { table: t, row: x, close: () => setDialog('') }
  const immutable = !!x.paperIds
  const account = t === accountTable,
    item = t === itemTable
  const expense = rows('expenses').find((r) => r.sourceTable === t && r.source === x.id)
  const tools = (
    <>
      {t === 'sales-invoices' && books.open(t, x) > 0 && (
        <Button
          variant="primary"
          icon="arrow-right"
          onClick={() => go('receipts/new', receiptForInvoice(x, m))}
        >
          Tahsil et
        </Button>
      )}
      {!immutable && !expense && (
        <LinkButton icon="pencil" href={demoUrl(t + '/edit/' + x.id)}>
          Düzenle
        </LinkButton>
      )}
      {!immutable && t !== 'contact-moves' && (
        <Button icon="copy" onClick={() => go(t + '/new', duplicate(t, x, m))}>
          Çoğalt
        </Button>
      )}
      <Button icon="printer" onClick={() => window.print()}>
        Yazdır
      </Button>
      <Button icon="mail" onClick={() => setDialog('mail')}>
        E-posta
      </Button>
      {!immutable && (
        <Button icon="trash-2" variant="danger" onClick={() => remove(t, [x], true)}>
          Sil
        </Button>
      )}
    </>
  )
  const footer = rows(t.replace(/s$/, '') + '-footers')
  return (
    <>
      <PageHeader title={x.name || x.ref || single(t)} actions={tools} />
      {dialog === 'mail' && <MailDialog {...dialogs} />}
      {dialog === 'prices' && <PriceDialog {...dialogs} />}
      {t === 'cariler' ? (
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
          <Stack variant="actions" className="mb">
            {item && x.kind !== 'service' && (
              <LinkButton icon="list" href={'/reports/stock-ledger?item=' + x.id}>
                Stok hareketleri
              </LinkButton>
            )}
            {item && (
              <Button icon="history" onClick={() => setDialog('prices')}>
                Son fiyatlar
              </Button>
            )}
            {x.paperIds?.map((k) => (
              <LinkButton key={k} href={demoUrl(pathFor('papers', k))} icon="receipt-text">
                {label('papers', k)}
              </LinkButton>
            ))}
            {x.party && (
              <LinkButton href={'/reports/contact-statement?party=' + x.party} icon="book-open">
                Cari ekstresi
              </LinkButton>
            )}
            {account && (
              <Button icon="plus" onClick={() => go('receipts/new', { bank: x.id })}>
                {single('receipts')}
              </Button>
            )}
            {item && (
              <Button
                icon="plus"
                onClick={() =>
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
              >
                {single('sales-invoices')}
              </Button>
            )}
          </Stack>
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
