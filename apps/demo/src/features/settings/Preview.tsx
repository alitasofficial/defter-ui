import { accountTable, demoUrl, pathFor, reportGroups, standard, title } from '../../domain/navigation'
import {
  Alert,
  Badge,
  AmountText,
  DecimalInput,
  DateInput,
  MoneyInput,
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
import { useDateDraft } from '../../app/useDateDraft'
import { useDemo } from '../../app/Demo'
import { amountSum, decimal, norm, today, uid } from '../../domain/values'
import type { Fields } from '../../domain/types'
import { receiptForInvoice } from '../records/actions'

function Bank() {
  const m = useDemo()
  const { rows, choices, label, books, go, fmt, money } = m
  const [bank, setBank] = useState('')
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
      ) : rows(accountTable).length ? null : (
        <EmptyState
          title="Henüz bir hesap yok"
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
  const { rows, go, money, put, toast, markDirty, markSaved } = useDemo()
  const date = useDateDraft(today())
  const [error, setError] = useState('')
  const [symbol, setSymbol] = useState('USD')
  const [rate, setRate] = useState('40')
  const [qty, setQty] = useState('100')
  const t = 'exchange-rates'
  return (
    <>
      <p className="hint">Kurlar örnektir. Canlı fiyat alınmaz.</p>
      <Form
        onChange={() => {
          markDirty()
          setError('')
        }}
        onSubmit={(e) => {
          e.preventDefault()
          if (rows(t).some((x) => x.name === symbol && x.date === date.iso))
            return setError('Bu tarih ve para birimi için kur zaten var.')
          if (
            put(t, {
              id: '',
              name: symbol,
              date: date.iso,
              rate: decimal(rate, 6),
              form: 'exchange-rate-form',
            })
          ) {
            markSaved()
            go(t)
            toast('Kur kaydedildi.')
          }
        }}
      >
        <Grid variant="wrap">
          <Card title="Kur bilgileri">
            <Stack>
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
                <DateInput label="Tarih" fieldWidth="small" name="date" {...date.input} required />
              </Grid>
              <Grid variant="wrap">
                <DecimalInput
                  label="Örnek TL kuru"
                  fieldWidth="small"
                  precision={6}
                  value={rate}
                  onChange={setRate}
                  required
                  min={0.000001}
                  max={1e12}
                />
                <MoneyInput
                  label="Döviz tutarı"
                  fieldWidth="small"
                  value={qty}
                  currency={symbol}
                  onChange={setQty}
                  required
                  min={0}
                  max={1e12}
                />
              </Grid>
              <output>
                TL karşılığı:{' '}
                <strong>
                  <AmountText value={decimal(rate, 6) * decimal(qty)} format={money} />
                </strong>
              </output>
            </Stack>
          </Card>
        </Grid>
        {error && <Alert tone="danger">{error}</Alert>}
        <Stack variant="actions">
          <Button variant="primary" icon="check" type="submit">
            Kuru kaydet
          </Button>
          <LinkButton href={demoUrl(t)}>Kayıtlı kurlar</LinkButton>
          <LinkButton variant="ghost" href="/settings">
            İptal
          </LinkButton>
        </Stack>
      </Form>
    </>
  )
}
function Shortcuts({ pass }: { pass: boolean }) {
  const { rows, change, toast, remove, markDirty, markSaved } = useDemo()
  const [error, setError] = useState('')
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
        onChange={() => {
          markDirty()
          setError('')
        }}
        onSubmit={(e) => {
          e.preventDefault()
          const fields = Object.fromEntries(new FormData(e.currentTarget)) as Fields
          const name = fields.name.trim()
          if (!name || list.some((x) => norm(x.name) === norm(name)))
            return setError('Geçerli ve benzersiz bir ad girin.')
          change((c) => {
            ;(c.tables[t] ??= []).unshift({ ...fields, name, id: uid() })
          }, name + ' eklendi')
          e.currentTarget.reset()
          markSaved()
          toast(name + ' eklendi.')
        }}
      >
        <Grid variant="wrap">
          <Card title={pass ? 'Yeni deneme etiketi' : 'Yeni kısayol'}>
            <Stack>
              <Input label="Ad" fieldWidth="medium" name="name" required error={error} />
              {!pass && (
                <Select
                  label="Hedef sayfa"
                  fieldWidth="medium"
                  name="path"
                  defaultValue="sales-invoices"
                  options={links.map((k) => [k, title(k)])}
                />
              )}
            </Stack>
          </Card>
        </Grid>
        <Stack variant="actions" className="mb">
          <Button type="submit" variant="primary" icon="check">
            {pass ? 'Deneme etiketi oluştur' : 'Kısayol ekle'}
          </Button>
          <LinkButton variant="ghost" href="/settings">
            İptal
          </LinkButton>
        </Stack>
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
            Geri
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
