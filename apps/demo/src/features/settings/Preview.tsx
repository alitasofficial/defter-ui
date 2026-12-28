import { accountTable, demoUrl, pathFor, reportGroups, standard, title } from '../../domain/navigation'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Form,
  Grid,
  Input,
  Link,
  LinkButton,
  PageHeader,
  Select,
  Stack,
  StatCard,
  Table,
} from '@defter/ui'
import { useState } from 'react'
import DemoLink from '../../app/DemoLink'
import { useDemo } from '../../app/Demo'
import { amountSum, norm, today, uid } from '../../domain/values'
import type { Fields } from '../../domain/types'
import { receiptForInvoice } from '../records/actions'

function Bank() {
  const m = useDemo()
  const { rows, choices, label, books, go, fmt, money } = m
  const [bank, setBank] = useState(rows(accountTable)[0]?.id || '')
  const invoice = 'sales-invoices'
  const moves = rows(invoice)
    .filter((r) => books.open(invoice, r) > 0)
    .slice(0, 6)
  return (
    <>
      <p className="hint">
        Açık satış faturalarından örnek ekstre oluşturulur. Aktarılan işlemleri kaydetmeden önce
        inceleyebilirsiniz.
      </p>
      <Card title="Ekstre hesabı">
        <Select
          label="Hesap"
          fieldWidth="medium"
          options={choices(accountTable)}
          value={bank}
          onChange={(e) => setBank(e.target.value)}
        />
      </Card>
      {bank ? (
        <Card title={'Örnek ekstre · ' + label(accountTable, bank)} padded={false}>
          <Table
            label="Örnek ekstre"
            headers={['Tarih', 'Cari', 'Eşleşen fatura', 'Tutar', '']}
            numeric={[3]}
            rows={moves.map((r) => [
              fmt(today()),
              label('cariler', r.party),
              <Link href={demoUrl(pathFor(invoice, r.id))}>{r.ref}</Link>,
              money(books.open(invoice, r)),
              <Button
                size="small"
                icon="arrow-right"
                onClick={() => go('receipts/new', { ...receiptForInvoice(r, m), bank })}
              >
                Aktar
              </Button>,
            ])}
            empty={<EmptyState title="Eşleşen açık fatura yok" />}
          />
        </Card>
      ) : (
        <EmptyState
          title="Önce bir hesap seçin"
          action={<LinkButton href={demoUrl(accountTable + '/new')}>Yeni hesap</LinkButton>}
        />
      )}
    </>
  )
}
function Portal() {
  const { rows, choices, label, books, fmt, money, state } = useDemo()
  const [party, setParty] = useState(rows('cariler')[0]?.id || '')
  const [open, setOpen] = useState(false)
  const t = 'sales-invoices'
  const list = rows(t).filter((x) => x.party === party && (!open || books.open(t, x) > 0))
  const total = money(amountSum(list, (x) => books.open(t, x)))
  return (
    <>
      <p className="hint">
        Seçili carinin satış faturaları bu tarayıcıda önizlenir. Erişim bağlantısı oluşturulmaz.
      </p>
      <Card title="Fatura filtreleri" className="no-print">
        <Stack variant="filters">
          <Select
            label="Cari"
            fieldWidth="medium"
            value={party}
            onChange={(e) => setParty(e.target.value)}
            options={choices('cariler')}
          />
          <Checkbox
            label="Yalnızca açık faturalar"
            checked={open}
            onChange={(e) => setOpen(e.target.checked)}
          />
        </Stack>
      </Card>
      {party ? (
        <>
          <Grid variant="stats">
            <StatCard label="Firma" value={label('cariler', party)} />
            <StatCard label="Gösterilen fatura" value={list.length} />
            <StatCard label="Açık satış tutarı" value={total} />
          </Grid>
          <Card title="Faturalar" padded={false}>
            <Table
              label="Faturalar"
              headers={['Tarih', 'Fatura', 'Vade', 'Durum', 'Toplam', 'Kalan']}
              numeric={[4, 5]}
              rows={list.map((r) => [
                fmt(r.date),
                <Link href={demoUrl(pathFor(t, r.id))}>{r.ref}</Link>,
                r.due ? fmt(r.due) : '—',
                <Badge>{state(t, r)}</Badge>,
                money(r.amount),
                money(books.open(t, r)),
              ])}
              totals={['Toplam', '', '', '', money(amountSum(list, (x) => x.amount)), total]}
            />
          </Card>
        </>
      ) : (
        <EmptyState
          title="Bir cari seçin"
          action={<LinkButton href="/cariler/new">Yeni cari</LinkButton>}
        />
      )}
    </>
  )
}
const rates: Record<string, number> = { USD: 40, EUR: 45, GBP: 50 }
function Fx() {
  const { rows, go, money, put, toast } = useDemo()
  const [symbol, setSymbol] = useState('USD')
  const [rate, setRate] = useState('40')
  const [qty, setQty] = useState('100')
  const t = 'exchange-rates'
  return (
    <>
      <p className="hint">Kurlar örnektir. Canlı fiyat alınmaz.</p>
      <Form
        onSubmit={(e) => {
          e.preventDefault()
          const date = String(new FormData(e.currentTarget).get('date'))
          if (rows(t).some((x) => x.name === symbol && x.date === date))
            return toast('Bu tarih ve para birimi için kur zaten var.')
          if (put(t, { id: '', name: symbol, date, rate: Number(rate), form: 'exchange-rate-form' }))
            go(t)
        }}
      >
        <Card
          title="Kur bilgileri"
          footer={
            <>
              <Button variant="primary" type="submit">
                Kuru kaydet
              </Button>
              <LinkButton href={demoUrl(t)}>Kayıtlı kurlar</LinkButton>
            </>
          }
        >
          <Grid variant="wrap">
            <Select
              label="Döviz"
              fieldWidth="small"
              value={symbol}
              options={Object.keys(rates)}
              onChange={(e) => {
                setSymbol(e.target.value)
                setRate(String(rates[e.target.value]))
              }}
            />
            <Input
              label="Tarih"
              fieldWidth="small"
              type="date"
              name="date"
              defaultValue={today()}
              required
            />
            <Input
              label="Örnek TL kuru"
              fieldWidth="small"
              type="number"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              required
              min="0.000001"
              step="any"
            />
            <Input
              label="Döviz tutarı"
              fieldWidth="small"
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              required
              min={0}
              step="0.01"
            />
          </Grid>
        </Card>
      </Form>
      <Card title="TL karşılığı">
        <output>{money(Number(rate) * Number(qty))}</output>
      </Card>
    </>
  )
}
function Shortcuts({ pass }: { pass: boolean }) {
  const { rows, change, toast, remove } = useDemo()
  const t = pass ? 'sample-passes' : 'shortcuts'
  const list = rows(t)
  const links = [...standard, ...Object.values(reportGroups).flat()]
  return (
    <>
      <p className="hint">
        {pass
          ? 'Deneme etiketleri hiçbir sisteme erişim sağlamaz. Gerçek anahtar girmeyin.'
          : 'Kısayollarınızı üstteki aramadan açabilirsiniz. Harici betik çalıştırılmaz.'}
      </p>
      <Form
        onSubmit={(e) => {
          e.preventDefault()
          const fields = Object.fromEntries(new FormData(e.currentTarget)) as Fields
          const name = fields.name.trim()
          if (!name || list.some((x) => norm(x.name) === norm(name)))
            return toast('Geçerli ve benzersiz bir ad girin.')
          change((c) => {
            ;(c.tables[t] ??= []).unshift({ ...fields, name, id: uid() })
          }, name + ' eklendi')
          e.currentTarget.reset()
        }}
      >
        <Card
          title={pass ? 'Yeni deneme etiketi' : 'Yeni kısayol'}
          footer={
            <Button type="submit" variant="primary">
              {pass ? 'Deneme etiketi oluştur' : 'Kısayol ekle'}
            </Button>
          }
        >
          <Grid variant="wrap">
            <Input label="Ad" fieldWidth="medium" name="name" required />
            {!pass && (
              <Select
                label="Hedef sayfa"
                fieldWidth="medium"
                name="path"
                defaultValue="sales-invoices"
                options={links.map((k) => [k, title(k)])}
              />
            )}
          </Grid>
        </Card>
      </Form>
      <Card title={pass ? 'Deneme etiketleri' : 'Kısayollar'} padded={false}>
        <Table
          label="Tanımlar"
          headers={['Ad', pass ? 'Örnek değer' : 'Sayfa', '']}
          rows={list.map((x) => [
            x.name,
            pass ? 'DEMO-' + x.id : <DemoLink path={x.path}>{title(x.path || '')}</DemoLink>,
            <Button size="small" variant="danger" icon="trash-2" onClick={() => remove(t, [x])}>
              {pass ? 'İptal et' : 'Kaldır'}
            </Button>,
          ])}
        />
      </Card>
    </>
  )
}
const names: Fields = {
  bank: 'Banka entegrasyonu',
  portal: 'Cari portalı',
  fx: 'Kur servisi',
  passes: 'Erişim tokenleri',
  links: 'Uzantılar · Kısayollar',
}
export default function Preview({ kind }: { kind: string }) {
  return (
    <>
      <PageHeader
        title={names[kind]}
        actions={
          <LinkButton href="/settings" icon="arrow-left">
            Ayarlar
          </LinkButton>
        }
      />
      {kind === 'bank' ? (
        <Bank />
      ) : kind === 'portal' ? (
        <Portal />
      ) : kind === 'fx' ? (
        <Fx />
      ) : (
        <Shortcuts pass={kind === 'passes'} />
      )}
    </>
  )
}
