import {
  accountTable,
  catalog,
  demoTables,
  demoUrl,
  itemTable,
  single,
  title,
} from '../../domain/navigation'
import {
  Button,
  Card,
  Checkbox,
  Form,
  Grid,
  Alert,
  AutoGrowTextarea,
  DateInput,
  DecimalInput,
  MoneyInput,
  PercentageInput,
  QuantityInput,
  Stack,
  Input,
  LinkButton,
  PageHeader,
  Select,
} from '@defter/ui'
import { useState, type ReactNode } from 'react'
import { useDateDraft } from '../../app/useDateDraft'
import { useDemo } from '../../app/Demo'
import { settingsRecords, formKeys } from '../../domain/modules.json'
import { decimal, inputNumber, norm, rnd, taxPrecision, today, uid } from '../../domain/values'
import type { Fields, Row } from '../../domain/types'
import { copyReceipt } from '../records/actions'

const compactFields = new Set([
  'Sembol',
  'Ondalık Basamak',
  'Minimal ondalık basamakları',
  'Birimi',
  'Mik',
  'Pozisyon',
  'Tip',
  'Boyutu',
  'Width',
  'Height',
  'Tekrar',
  'Tarihinden',
  'Tarihine',
  '... ve miktarıdır',
])

function targetTable(t: string) {
  const tables: Fields = {
    'bank-or': accountTable,
    inventory: itemTable,
    investment: 'investments',
    fixed: 'fixed-assets',
    intangible: 'intangible-assets',
    employee: 'employees',
    special: 'special-accounts',
    capital: 'capital-accounts',
    'balance-sheet': '',
  }
  const prefix = Object.keys(tables).find((k) => t.startsWith(k))
  return prefix ? tables[prefix] : 'cariler'
}
function Extras({ t, x }: { t: string; x: Partial<Row> }) {
  const { books, choices } = useDemo()
  const shown = new Set([
    'Ad',
    'Ürün Adı',
    'Tarih',
    'Tutar',
    'Vergi Oranı',
    'Cari',
    'Script',
    'Müşteri',
    'Satıcı',
  ])
  if (t.endsWith('footer-form')) return null
  const nodes: ReactNode[] = []
  for (const [i, label] of (catalog[t]?.fields || []).entries()) {
    if (shown.has(label) || label.includes('Kolon') || label.startsWith('@@')) continue
    shown.add(label)
    const name = 'f' + i
    const props = { label, name, defaultValue: String(x[name] ?? '') }
    if (['Kod', 'Ürün Kodu'].includes(label))
      nodes.push(<Input key={i} name="code" label="Kod" fieldWidth="small" defaultValue={x.code} />)
    else if (label === 'Hesap')
      nodes.push(
        <Select
          key={i}
          name="account"
          fieldWidth="medium"
          label={label}
          options={books.accounts()}
          defaultValue={String(x.account || '')}
        />,
      )
    else if (label === 'Envanter Ürünü')
      nodes.push(
        <Select
          key={i}
          name="item"
          label={label}
          fieldWidth="medium"
          options={choices(itemTable)}
          defaultValue={x.item}
        />,
      )
    else if (/Otomatik|Gizle|Göster|Etkin|Yazdır/.test(label))
      nodes.push(<Checkbox key={i} label={label} name={name} defaultChecked={!!x[name]} />)
    else if (['Açıklama', 'Seçenekler'].includes(label))
      nodes.push(<AutoGrowTextarea fieldWidth="medium" key={i} {...props} />)
    else
      nodes.push(<Input key={i} {...props} fieldWidth={compactFields.has(label) ? 'small' : 'medium'} />)
  }
  return nodes
}

export default function Definition() {
  const {
    route: { key: t, id },
    change,
    markDirty,
    markSaved,
    go,
    toast,
    choices,
    validate,
    label,
    get,
    rows,
    nextRef,
  } = useDemo()
  const parent =
    (settingsRecords as Fields)[t] ||
    Object.keys(catalog).find((k) => catalog[k]?.links?.[t]) ||
    'settings'
  const x: Partial<Row> = get(parent, id) || {}
  const recurring =
    t.startsWith('recurring-') && demoTables.find((q) => (formKeys as Fields)[q] === t.slice(10))
  const initial = t.includes('starting-balance')
  const target = initial || t === 'inventory-unit-cost-form' || t === 'investment-market-price-form'
  const dest = target ? targetTable(t) : ''
  const date = useDateDraft(x.date || (t === 'forecast-form' ? '' : today()))
  const [targetId, setTargetId] = useState(String(x.target || ''))
  const openingAccount = initial && dest === accountTable ? get(dest, targetId) : undefined
  const [amount, setAmount] = useState(inputNumber(x.foreignAmount ?? x.amount))
  const [rate, setRate] = useState(inputNumber(x.rate))
  const [problem, setProblem] = useState('')
  const quantity = initial && dest === itemTable
  const precision = quantity || (target && !initial) ? 6 : 2
  function copy() {
    if (!recurring) return
    const source = get(recurring, x.source)
    if (!source) return setProblem('Kaynak belge bulunamadı.')
    if (recurring === 'receipts')
      return go('receipts/new', copyReceipt(source, { get, nextRef }, x.date))
    const copy: Partial<Row> = { ...source, date: x.date, ref: nextRef(recurring) }
    delete copy.id
    delete copy.invoice
    delete copy.due
    go(recurring + '/new', copy)
  }
  function save(fields: Fields) {
    const r: Row = { ...fields, id: x.id || '', form: t }
    if (fields.date != null) r.date = date.iso
    if (fields.amount != null) r.amount = decimal(amount, precision, initial || !target)
    if (fields.rate != null) r.rate = decimal(rate, t === 'tax-code-form' ? taxPrecision : 6)
    if ((r.amount != null && !Number.isFinite(r.amount)) || (r.rate != null && !Number.isFinite(r.rate)))
      return setProblem('Tutarı ve oranı kontrol edin.')
    if (openingAccount && r.amount != null) {
      r.foreignAmount = r.amount
      r.amount = rnd(r.amount * (openingAccount.openingRate || 1))
    }
    if (fields.target) {
      r.name = label(dest, fields.target)
      if (initial && rows(parent).some((a) => a.target === r.target && a.id !== r.id))
        return setProblem('Bu kartın bir açılış tanımı var. Mevcut satırı düzenleyin.')
    }
    if (
      !r.name?.trim() ||
      rows(parent).some(
        (a) => a.id !== r.id && norm(a.name) === norm(r.name) && a.date === r.date && a.form === t,
      )
    )
      return setProblem('Geçerli ve benzersiz bir tanım girin.')
    const error = validate(parent, r)
    if (error) return setProblem(error)
    change(
      (c) => {
        const list = (c.tables[parent] ??= [])
        const index = list.findIndex((a) => a.id === r.id)
        if (index >= 0) list[index] = r
        else list.unshift({ ...r, id: uid() })
        const card = c.tables[dest]?.find((x) => x.id === fields.target)
        if (card && t === 'inventory-unit-cost-form') card.cost = r.amount
        if (card && initial && [accountTable, itemTable].includes(dest)) card.opening = r.amount
        if (card && openingAccount) card.foreignOpening = r.foreignAmount
      },
      title(t) + ' kaydedildi',
      parent,
    )
    markSaved()
    go(parent)
    toast('Tanım kaydedildi.')
  }
  return (
    <>
      <PageHeader
        title={title(t)}
        actions={
          <LinkButton href={demoUrl(parent)} icon="arrow-left">
            Geri
          </LinkButton>
        }
      />
      <Form
        onChange={() => {
          markDirty()
          setProblem('')
        }}
        onSubmit={(e) => {
          e.preventDefault()
          save(Object.fromEntries(new FormData(e.currentTarget)) as Fields)
        }}
      >
        <Grid variant="wrap">
          <Card
            title={recurring ? 'Şablon bilgileri' : initial ? 'Açılış bilgileri' : 'Tanım bilgileri'}
          >
            <Stack>
              {recurring ? (
                <>
                  <Input
                    label="Şablon adı"
                    fieldWidth="medium"
                    name="name"
                    required
                    defaultValue={x.name}
                  />
                  <Select
                    label="Örnek belge"
                    fieldWidth="medium"
                    name="source"
                    options={choices(recurring, 'Seçin…', (r) => !r.paperIds)}
                    required
                    defaultValue={x.source}
                  />
                  <DateInput
                    label="Sonraki tarih"
                    fieldWidth="small"
                    name="date"
                    required
                    {...date.input}
                  />
                  <Select
                    label="Sıklık"
                    fieldWidth="small"
                    name="cycle"
                    options={['Aylık', 'Haftalık', 'Yıllık']}
                    defaultValue={String(x.cycle || 'Aylık')}
                  />
                </>
              ) : target ? (
                <>
                  {dest ? (
                    <Select
                      label={single(dest)}
                      fieldWidth="medium"
                      name="target"
                      required
                      value={targetId}
                      onChange={(e) => setTargetId(e.target.value)}
                      options={choices(dest)}
                    />
                  ) : (
                    <Input
                      name="name"
                      label="Hesap"
                      fieldWidth="medium"
                      required
                      defaultValue={x.name}
                    />
                  )}
                  {quantity ? (
                    <QuantityInput
                      label="Miktar"
                      name="amount"
                      fieldWidth="small"
                      value={amount}
                      onChange={setAmount}
                      required
                    />
                  ) : (
                    <MoneyInput
                      label={initial ? 'Açılış tutarı' : 'Birim fiyatı'}
                      currency={openingAccount?.currency}
                      name="amount"
                      fieldWidth="small"
                      value={amount}
                      onChange={setAmount}
                      precision={precision}
                      min={initial ? -1e12 : 0}
                      max={1e12}
                      required
                    />
                  )}
                  {!initial && (
                    <DateInput label="Tarih" fieldWidth="small" name="date" required {...date.input} />
                  )}
                </>
              ) : (
                <>
                  <Input
                    label={t === 'forecast-form' ? 'Hedef adı' : 'Ad'}
                    fieldWidth={t === 'exchange-rate-form' ? 'small' : 'medium'}
                    name="name"
                    required
                    defaultValue={x.name}
                  />
                  {t === 'tax-code-form' && (
                    <PercentageInput
                      label="Vergi oranı (%)"
                      name="rate"
                      fieldWidth="small"
                      required
                      min={0}
                      max={100}
                      precision={taxPrecision}
                      value={rate}
                      onChange={setRate}
                    />
                  )}
                  {t === 'forecast-form' && (
                    <>
                      <DateInput label="Dönem" fieldWidth="small" name="date" required {...date.input} />
                      <MoneyInput
                        label="Hedef kâr"
                        name="amount"
                        fieldWidth="small"
                        required
                        min={-1e12}
                        max={1e12}
                        value={amount}
                        onChange={setAmount}
                      />
                    </>
                  )}
                  {t.endsWith('-footer-form') && (
                    <AutoGrowTextarea
                      fieldWidth="medium"
                      label="Altbilgi"
                      name="description"
                      required
                      defaultValue={x.description}
                    />
                  )}
                  {t === 'exchange-rate-form' && (
                    <>
                      <DecimalInput
                        label="Kur"
                        name="rate"
                        fieldWidth="small"
                        required
                        precision={6}
                        min={0.000001}
                        max={1e12}
                        value={rate}
                        onChange={setRate}
                      />
                      <DateInput label="Tarih" fieldWidth="small" name="date" required {...date.input} />
                    </>
                  )}
                  {['payment-rule-form', 'receipt-rule-form'].includes(t) && (
                    <Select
                      label="Cari"
                      fieldWidth="medium"
                      name="party"
                      options={choices('cariler')}
                      required
                      defaultValue={x.party}
                    />
                  )}
                  <Extras t={t} x={x} />
                </>
              )}
            </Stack>
          </Card>
        </Grid>
        {problem && <Alert tone="danger">{problem}</Alert>}
        <Stack variant="actions">
          <Button variant="primary" icon="check" type="submit">
            Kaydet
          </Button>
          {x.id && recurring && (
            <Button icon="copy" onClick={copy}>
              Belgeye aktar
            </Button>
          )}
          <LinkButton href={demoUrl(parent)} variant="ghost">
            İptal
          </LinkButton>
        </Stack>
      </Form>
      <p className="hint">
        {recurring
          ? 'Belgeye aktar ile yeni kaydı inceleyip kaydedin. Şablon arka planda çalışmaz.'
          : 'Bu tanım yerel demoda saklanır.'}
      </p>
    </>
  )
}
