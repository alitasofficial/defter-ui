import { accountTable, demoUrl, itemTable, master, single } from '../../domain/navigation'
import {
  Button,
  Card,
  Form,
  Grid,
  Input,
  LinkButton,
  Modal,
  PageHeader,
  Select,
  Textarea,
  type Option,
} from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import { fNames, schema, refMap } from '../../domain/modules.json'
import { parseNumber, rnd, today } from '../../domain/values'
import type { Fields, Row } from '../../domain/types'

const quickSchema: Fields = {
  cariler: 'name! code email',
  [itemTable]: 'name! code! unit! price cost tax opening',
  [accountTable]: 'name! code type opening',
}
const labels: Record<string, Fields> = {
  [itemTable]: { opening: 'Açılış miktarı' },
  cariler: { name: 'Ad / Unvan' },
  'bank-reconciliations': { amount: 'Ekstre bakiyesi' },
  employees: { amount: 'Aylık maaş' },
  'billable-time': { qty: 'Saat', price: 'Saatlik ücret' },
  projects: { amount: 'Bütçe' },
}
const numeric = ['openingRate', 'cost', 'amount', 'qty', 'tax', 'price', 'opening', 'limit', 'rate']
const names: Fields = fNames
const specs: Fields = schema
const refs: Fields = refMap
const controls: Record<string, Option[]> = {
  type: ['Banka', 'Kasa'],
  active: [
    ['yes', 'Aktif'],
    ['no', 'Pasif'],
  ],
  kind: [
    ['product', 'Ürün'],
    ['service', 'Hizmet'],
  ],
}
type Props = {
  table: string
  record?: Partial<Row>
  onCreate?: (row: Row) => void
  onClose?: () => void
}
export default function SimpleForm({ table, record = {}, onCreate, onClose }: Props) {
  const { get, choices, fx, nextRef, commit, put, toast } = useDemo()
  const quick = !!onCreate,
    product = table === itemTable,
    party = table === 'cariler',
    billable = table === 'billable-time'
  const items = (quick ? quickSchema[table] : specs[table] || 'name! code date amount description')
    .split(' ')
    .map((s) => ({ key: s.replace('!', ''), required: s.endsWith('!') }))
  const [values, setValues] = useState<Fields>(() => {
    const defaults: Partial<Row> = {
      date: today(),
      ref: nextRef(table),
      unit: 'adet',
      tax: 20,
      opening: 0,
      type: 'Banka',
      kind: 'product',
      active: 'yes',
      currency: 'TRY',
      openingRate: 1,
    }
    const initial = { ...defaults, ...record }
    if (party && record.foreignOpening != null) initial.opening = record.foreignOpening
    return Object.fromEntries(items.map(({ key }) => [key, String(initial[key] ?? '')]))
  })
  function update(key: string, value: string) {
    const next = { ...values, [key]: value }
    if (key === 'currency') next.openingRate = String(fx.rate(value))
    if (key === 'employee' && table === 'payslips')
      next.amount = String(get('employees', value)?.amount || 0)
    if (billable) next.amount = String(rnd(+next.qty * +next.price))
    setValues(next)
  }
  function save(more: boolean) {
    const r: Row = { id: '', ...record }
    for (const [k, v] of Object.entries(values)) r[k] = numeric.includes(k) ? parseNumber(v) : v.trim()
    if (items.some((x) => x.required && !values[x.key]?.trim()) || (master.includes(table) && !r.name))
      return toast('Zorunlu alanları doldurun.')
    if (product) {
      r.kind ||= 'product'
      r.active ||= 'yes'
      if (r.kind === 'service') r.opening = 0
    }
    if (party) {
      r.currency ||= 'TRY'
      r.openingRate = r.currency === 'TRY' ? 1 : r.openingRate
      if (!r.openingRate || r.openingRate <= 0) return toast('Açılış kuru pozitif olmalı.')
      r.foreignOpening = r.opening || 0
      r.opening = rnd(r.foreignOpening * r.openingRate)
    }
    if (
      (r.tax || 0) > 100 ||
      [r.tax, r.qty, r.price, r.cost, r.limit].some((n) => n != null && n < 0) ||
      (table !== 'bank-reconciliations' && (r.amount || 0) < 0)
    )
      return toast('Miktar, tutar ve oranları kontrol edin.')
    if (onCreate) {
      const result = put(table, r)
      if (result) onCreate(result)
    } else commit(table, r, more)
  }
  const heading = record.id ? single(table) + ' · Düzenle' : 'Yeni ' + single(table)
  const form = (
    <Form
      id="simple-form"
      onSubmit={(e) => {
        e.preventDefault()
        save((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'more')
      }}
    >
      <Grid variant="wrap">
        {items.map(({ key: k, required }) => {
          if (
            (k === 'openingRate' && values.currency === 'TRY') ||
            (k === 'opening' && values.kind === 'service')
          )
            return null
          const label =
            k === 'opening' && party
              ? 'Açılış (' + values.currency + ' · + alacak / − borç)'
              : labels[table]?.[k] || names[k]
          const common = { name: k, label, required, value: values[k] }
          const options =
            controls[k] ||
            (k === 'currency'
              ? fx.codes
              : refs[k]
                ? choices(
                    k === 'asset' && table === 'amortization-entries' ? 'intangible-assets' : refs[k],
                  )
                : null)
          if (options)
            return (
              <Select
                key={k}
                {...common}
                fieldWidth={refs[k] ? 'medium' : 'small'}
                options={options}
                onChange={(e) => update(k, e.target.value)}
              />
            )
          if (['description', 'billing', 'shipping', 'note'].includes(k))
            return <Textarea key={k} {...common} onChange={(e) => update(k, e.target.value)} />
          const type = numeric.includes(k)
            ? 'number'
            : k === 'date' || k === 'email'
              ? k
              : k === 'phone'
                ? 'tel'
                : 'text'
          return (
            <Input
              key={k}
              {...common}
              type={type}
              fieldWidth={['name', 'email', 'iban'].includes(k) ? 'medium' : 'small'}
              step={type === 'number' ? 'any' : undefined}
              readOnly={billable && k === 'amount'}
              onChange={(e) => update(k, e.target.value)}
            />
          )
        })}
      </Grid>
    </Form>
  )
  const action = (
    <Button type="submit" form="simple-form" variant="primary" icon="check">
      {record.id ? 'Güncelle' : 'Oluştur'}
    </Button>
  )
  if (onClose)
    return (
      <Modal
        open
        title={heading}
        onClose={onClose}
        footer={
          <>
            <Button onClick={onClose}>Vazgeç</Button>
            {action}
          </>
        }
      >
        {form}
      </Modal>
    )
  return (
    <>
      <PageHeader title={heading} />
      <Card
        title={single(table)}
        footer={
          <>
            {action}
            {!record.id && (
              <Button type="submit" form="simple-form" value="more">
                Oluştur ve yeni ekle
              </Button>
            )}
            <LinkButton href={demoUrl(table)}>Vazgeç</LinkButton>
          </>
        }
      >
        {form}
      </Card>
    </>
  )
}
