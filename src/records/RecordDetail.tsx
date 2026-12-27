import { BalancePreview } from '../operations/ContactMoves'
import { useState, type ReactNode } from 'react'
import { useDemo } from '../app/Demo'
import { Badge, Button, Card, InfoGrid, LinkButton, PageHeader, StatCard, Table } from '../components'
import {
  accountTable,
  invoices,
  itemTable,
  master,
  single,
  title,
  pathFor,
  tableKeys,
} from '../domain/navigation'
import { converts } from '../domain/modules.json'
import { amountSum, calc, caption, rowTotal } from '../domain/values'
import { moveKind } from '../domain/moves'
import { sourceOK } from '../domain/trade'
import type { Row } from '../domain/types'
import { Activity, Contact } from './Activity'
import { conversion, duplicate } from './actions'
import { tone } from './columns'
import { MailDialog, ReturnDialog, PriceDialog, QuoteDialog } from './DetailDialogs'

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
    <div className="cards">
      {pairs.map(([k, v]) => (
        <StatCard key={k} label={k} value={v} />
      ))}
    </div>
  )
}

function Details({ table: t, row: x }: Props) {
  const { company, label, get, fx, state, num, money, fmt } = useDemo()
  const document = x.documentTitle || (t === 'contact-moves' ? moveKind(x) : single(t))
  const inv =
    t === 'shipments'
      ? get(invoices[0], x.invoice)
        ? invoices[0]
        : invoices[1]
      : t === 'receipts'
        ? invoices[0]
        : invoices[1]
  const status = x.paymentStatus || state(t, x)
  function linked(k: string, id?: string) {
    const target = get(k, id)
    return target ? <a href={'#' + pathFor(k, target.id)}>{label(k, id)}</a> : null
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
    ['Bağlı fatura', linked(inv, x.invoice)],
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
    ['Çıkış deposu', x.fromLocation],
    ['Giriş deposu', x.toLocation],
    ['Şoför', x.driver],
    ['Araç', caption(get('vehicles', x.vehicle))],
    ['Ödeyen', x.paymentResponsibility],
    ['Nakliye', x.freight != null && money(x.freight)],
    ['Kategori', x.category],
    ['Bölüm', x.department],
    [
      'Yön',
      x.side &&
        ({ in: 'Giriş', out: 'Çıkış', debit: 'Borç', credit: 'Alacak' } as Record<string, string>)[
          x.side
        ],
    ],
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
          <a href={'#' + pathFor(k, r.id)}>{r.ref || r.name}</a>,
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
  const { go, remove, books, toast, remaining, rows, get, label, commit } = m
  const [dialog, setDialog] = useState('')
  const dialogs = { table: t, row: x, close: () => setDialog('') }
  const immutable = !!x.paperIds
  const isInvoice = invoices.includes(t),
    account = t === accountTable,
    item = t === itemTable
  const expense = rows('expenses').find((r) => r.sourceTable === t && r.source === x.id)
  const destinations = ((converts as Record<string, string[]>)[t] || []).filter(
    (k) => !['receipts', 'payments'].includes(k) || books.open(t, x) > 0,
  )
  function convert(dest: string) {
    if (['credit-notes', 'debit-notes'].includes(dest)) {
      if (!remaining(dest, x, '').some((n: number) => n > 0))
        return toast('Bu faturanın iade edilebilir miktarı kalmadı.')
      return setDialog('return')
    }
    go(dest + '/new', conversion(t, x, dest, m))
  }
  const tools = (
    <>
      {destinations.map((dest, i) => (
        <Button
          key={dest}
          variant={i ? 'default' : 'primary'}
          icon={i ? 'plus' : 'arrow-right'}
          onClick={() => convert(dest)}
        >
          {dest === 'payments'
            ? 'Ödeme yap'
            : dest === 'receipts'
              ? 'Tahsil et'
              : dest.includes('invoices')
                ? 'Faturaya dönüştür'
                : single(dest) + ' oluştur'}
        </Button>
      ))}
      {t === 'shipments' && (
        <Button
          icon="check"
          variant="primary"
          onClick={() =>
            commit(t, { ...x, paymentStatus: x.paymentStatus === 'Ödendi' ? 'Ödenmedi' : 'Ödendi' })
          }
        >
          {x.paymentStatus === 'Ödendi' ? 'Ödenmedi' : 'Ödendi'} işaretle
        </Button>
      )}
      {!immutable && !expense && (
        <LinkButton icon="pencil" href={'#' + t + '/edit/' + x.id}>
          Düzenle
        </LinkButton>
      )}
      {!immutable && !['expenses', 'shipments', 'contact-moves'].includes(t) && (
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
      {dialog === 'return' && <ReturnDialog {...dialogs} />}
      {dialog === 'prices' && <PriceDialog {...dialogs} />}
      {dialog === 'state' && <QuoteDialog {...dialogs} />}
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
          <div className="actions mb">
            {isInvoice && (
              <LinkButton href={'#shipments/new?invoice=' + x.id} icon="plus">
                Sevkiyat oluştur
              </LinkButton>
            )}
            {(t === invoices[0] || (t === 'shipments' && get(invoices[0], x.invoice))) && (
              <LinkButton href={'#packing-list/view/' + (isInvoice ? x.id : x.invoice)} icon="package">
                Paket listesi
              </LinkButton>
            )}
            {t === 'vehicles' && (
              <LinkButton href={'#shipments/new?vehicle=' + x.id} icon="plus">
                Sevkiyat oluştur
              </LinkButton>
            )}
            {account && (
              <LinkButton href={'#account-movements/new?bank=' + x.id} icon="plus">
                Manuel hesap hareketi
              </LinkButton>
            )}
            {sourceOK(t, x) &&
              (expense ? (
                <LinkButton href={'#' + pathFor('expenses', expense.id)}>
                  Masraf · {expense.ref}
                </LinkButton>
              ) : (
                <LinkButton href={'#expenses/new?sourceTable=' + t + '&source=' + x.id} icon="plus">
                  Masraf olarak sınıflandır
                </LinkButton>
              ))}
            {item && x.kind !== 'service' && (
              <LinkButton icon="list" href={'#stock-ledger?item=' + x.id}>
                Stok hareketleri
              </LinkButton>
            )}
            {item && (
              <Button icon="history" onClick={() => setDialog('prices')}>
                Son fiyatlar
              </Button>
            )}
            {t.endsWith('-quotes') && (
              <Button icon="check" onClick={() => setDialog('state')}>
                Durum değiştir
              </Button>
            )}
            {x.paperIds?.map((k) => (
              <LinkButton key={k} href={'#' + pathFor('papers', k)} icon="receipt-text">
                {label('papers', k)}
              </LinkButton>
            ))}
            {x.party && (
              <LinkButton href={'#contact-statement?party=' + x.party} icon="book-open">
                Cari ekstresi
              </LinkButton>
            )}
            {(account ? ['receipts', 'payments', 'inter-account-transfers'] : item ? invoices : []).map(
              (dest) => (
                <Button
                  icon="plus"
                  key={dest}
                  onClick={() =>
                    go(
                      dest + '/new',
                      account
                        ? { bank: x.id }
                        : {
                            lines: [
                              {
                                item: x.id,
                                description: x.name,
                                qty: 1,
                                unit: x.unit,
                                price: dest === invoices[0] ? x.price : x.cost,
                                tax: x.tax,
                                discount: 0,
                              },
                            ],
                          },
                    )
                  }
                >
                  {single(dest)}
                </Button>
              ),
            )}
          </div>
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
