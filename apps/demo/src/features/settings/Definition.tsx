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
  Input,
  LinkButton,
  PageHeader,
  Select,
  Textarea,
} from '@defter/ui'
import { type ReactNode } from 'react'
import { useDemo } from '../../app/Demo'
import { settingsRecords, formKeys } from '../../domain/modules.json'
import { norm, today, uid } from '../../domain/values'
import type { Fields, Row } from '../../domain/types'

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
    else if (['Açıklama', 'Seçenekler'].includes(label)) nodes.push(<Textarea key={i} {...props} />)
    else
      nodes.push(<Input key={i} {...props} fieldWidth={compactFields.has(label) ? 'small' : 'medium'} />)
  }
  return nodes
}

export default function Definition() {
  const {
    route: { key: t, id },
    change,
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
  function copy() {
    if (!recurring) return
    const source = get(recurring, x.source)
    if (!source) return toast('Kaynak belge bulunamadı.')
    const copy: Partial<Row> = { ...source, date: x.date, ref: nextRef(recurring) }
    delete copy.id
    delete copy.invoice
    delete copy.due
    go(recurring + '/new', copy)
  }
  function save(fields: Fields) {
    const r: Row = { ...fields, id: x.id || '', form: t }
    if (fields.amount != null) r.amount = Number(fields.amount)
    if (fields.rate != null) r.rate = Number(fields.rate)
    if (fields.target) {
      r.name = label(dest, fields.target)
      if (initial && rows(parent).some((a) => a.target === r.target && a.id !== r.id))
        return toast('Bu kartın bir açılış tanımı var. Mevcut satırı düzenleyin.')
    }
    if (
      !r.name?.trim() ||
      rows(parent).some(
        (a) => a.id !== r.id && norm(a.name) === norm(r.name) && a.date === r.date && a.form === t,
      )
    )
      return toast('Geçerli ve benzersiz bir tanım girin.')
    const error = validate(parent, r)
    if (error) return toast(error)
    change(
      (c) => {
        const list = (c.tables[parent] ??= [])
        const index = list.findIndex((a) => a.id === r.id)
        if (index >= 0) list[index] = r
        else list.unshift({ ...r, id: uid() })
        const card = c.tables[dest]?.find((x) => x.id === fields.target)
        if (card && t === 'inventory-unit-cost-form') card.cost = r.amount
        if (card && initial && [accountTable, itemTable].includes(dest)) card.opening = r.amount
      },
      title(t) + ' kaydedildi',
      parent,
    )
    go(parent)
    toast('Tanım kaydedildi.')
  }
  return (
    <>
      <PageHeader title={title(t)} />
      <Form
        onSubmit={(e) => {
          e.preventDefault()
          save(Object.fromEntries(new FormData(e.currentTarget)) as Fields)
        }}
      >
        <Card
          title={recurring ? 'Şablon bilgileri' : initial ? 'Açılış bilgileri' : 'Tanım bilgileri'}
          footer={
            <>
              <Button variant="primary" type="submit">
                Kaydet
              </Button>
              <LinkButton href={demoUrl(parent)}>Vazgeç</LinkButton>
              {x.id && recurring && (
                <Button icon="copy" onClick={copy}>
                  Belgeye aktar
                </Button>
              )}
            </>
          }
        >
          <Grid variant="wrap">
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
                <Input
                  label="Sonraki tarih"
                  fieldWidth="small"
                  type="date"
                  name="date"
                  required
                  defaultValue={x.date || today()}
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
                    defaultValue={String(x.target || '')}
                    options={choices(dest)}
                  />
                ) : (
                  <Input name="name" label="Hesap" fieldWidth="medium" required defaultValue={x.name} />
                )}
                <Input
                  name="amount"
                  fieldWidth="small"
                  label={initial ? (dest === itemTable ? 'Miktar' : 'Açılış tutarı') : 'Birim fiyatı'}
                  type="number"
                  required
                  step="any"
                  defaultValue={x.amount}
                />
                {!initial && (
                  <Input
                    label="Tarih"
                    fieldWidth="small"
                    type="date"
                    name="date"
                    required
                    defaultValue={x.date || today()}
                  />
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
                  <Input
                    label="Vergi oranı (%)"
                    fieldWidth="small"
                    name="rate"
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    required
                    defaultValue={x.rate}
                  />
                )}
                {t === 'forecast-form' && (
                  <>
                    <Input
                      label="Dönem"
                      fieldWidth="small"
                      type="date"
                      name="date"
                      required
                      defaultValue={x.date}
                    />
                    <Input
                      label="Hedef kâr"
                      fieldWidth="small"
                      type="number"
                      name="amount"
                      step="any"
                      required
                      defaultValue={x.amount}
                    />
                  </>
                )}
                {t.endsWith('-footer-form') && (
                  <Textarea label="Altbilgi" name="description" required defaultValue={x.description} />
                )}
                {t === 'exchange-rate-form' && (
                  <>
                    <Input
                      label="Kur"
                      fieldWidth="small"
                      name="rate"
                      type="number"
                      required
                      step="any"
                      min="0.000001"
                      defaultValue={x.rate}
                    />
                    <Input
                      label="Tarih"
                      fieldWidth="small"
                      type="date"
                      name="date"
                      required
                      defaultValue={x.date || today()}
                    />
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
          </Grid>
        </Card>
      </Form>
      <p className="hint">
        {recurring
          ? 'Belgeye aktar ile yeni kaydı inceleyip kaydedin. Şablon arka planda çalışmaz.'
          : 'Bu tanım yerel demoda saklanır.'}
      </p>
    </>
  )
}
