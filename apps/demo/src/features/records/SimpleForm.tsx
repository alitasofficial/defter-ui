import { accountTable, demoUrl, itemTable, pathFor, single } from '../../domain/navigation'
import {
  Alert,
  AutoGrowTextarea,
  Button,
  Card,
  DateInput,
  DecimalInput,
  Form,
  Grid,
  Input,
  LinkButton,
  Modal,
  MoneyInput,
  PageHeader,
  PercentageInput,
  QuantityInput,
  Select,
  Stack,
  type Option,
} from '@defter/ui'
import { useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { useDemo } from '../../app/Demo'
import { useDateDraft } from '../../app/useDateDraft'
import { fNames, schema, refMap } from '../../domain/modules.json'
import { decimal, inputNumber, rnd, taxPrecision, today } from '../../domain/values'
import type { Fields, Row } from '../../domain/types'

const quickSchema: Fields = {
  cariler: 'name! code email',
  [itemTable]: 'name! code! unit! price cost tax opening',
  [accountTable]: 'name! code type currency opening openingRate',
}
// Each column is a vertical stack. Only related short fields share a row.
type Section = [title: string, rows: string[]]
const sections: Record<string, Section[][]> = {
  cariler: [
    [
      ['Cari bilgileri', ['name', 'code alias', 'taxNumber group']],
      ['Hesap bilgileri', ['currency limit', 'opening openingRate']],
    ],
    [
      ['İletişim ve adresler', ['phone', 'email', 'billing', 'shipping']],
      ['Notlar', ['note']],
    ],
  ],
  [itemTable]: [
    [['Ürün bilgileri', ['name', 'code group', 'kind active', 'unit opening', 'description']]],
    [
      ['Fiyat ve vergi', ['price cost', 'tax']],
      ['Notlar', ['note']],
    ],
  ],
  [accountTable]: [
    [
      ['Hesap bilgileri', ['name', 'code type', 'iban', 'currency']],
      ['Açılış bilgileri', ['opening openingRate']],
    ],
  ],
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
  const { get, choices, fx, nextRef, validate, commit, put, returnTo, markDirty } = useDemo()
  const quick = !!onCreate,
    product = table === itemTable,
    party = table === 'cariler',
    hasOpeningCurrency = party || table === accountTable,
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
    if (hasOpeningCurrency && record.foreignOpening != null) initial.opening = record.foreignOpening
    return Object.fromEntries(
      items.map(({ key }) => {
        const value = initial[key]
        return [key, typeof value === 'number' ? inputNumber(value) : String(value ?? '')]
      }),
    )
  })
  const date = useDateDraft(values.date)
  const [errors, setErrors] = useState<Fields>({})
  const [problem, setProblem] = useState('')
  const rates = useRef<Fields>({})
  function update(key: string, value: string) {
    const next = { ...values, [key]: value }
    if (key === 'currency') {
      rates.current[values.currency] = values.openingRate
      next.openingRate = rates.current[value] ?? inputNumber(fx.rate(value))
    }
    if (key === 'employee' && table === 'payslips')
      next.amount = inputNumber(get('employees', value)?.amount || 0)
    if (billable) next.amount = inputNumber(rnd(decimal(next.qty, 6) * decimal(next.price, 6)))
    setValues(next)
    setProblem('')
    if (errors[key] || key === 'currency' || key === 'kind')
      setErrors({
        ...errors,
        [key]: '',
        ...(key === 'currency' && { openingRate: '' }),
        ...(key === 'kind' && { opening: '' }),
      })
  }
  function precision(key: string) {
    if (key === 'tax') return taxPrecision
    return ['openingRate', 'rate', 'qty', 'price', 'cost'].includes(key) ||
      (product && key === 'opening')
      ? 6
      : 2
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // A quick-create dialog may be mounted inside a document form via a portal.
    e.stopPropagation()
    const r: Row = { id: '', ...record }
    const issues: Fields = {}
    let first: HTMLElement | undefined
    for (const field of e.currentTarget.elements) {
      if (!(
        field instanceof HTMLInputElement ||
        field instanceof HTMLSelectElement ||
        field instanceof HTMLTextAreaElement
      ))
        continue
      const key = field.name
      if (!key) continue
      const text = field.value.trim()
      if (field.required && !text) issues[key] = 'Bu alan zorunludur.'
      else if (field.validity.typeMismatch) issues[key] = 'Geçerli bir e-posta adresi girin.'
      else if (!field.validity.valid) issues[key] = field.validationMessage
      if (issues[key]) first ??= field
      r[key] = numeric.includes(key)
        ? decimal(text || '0', precision(key), true)
        : key === 'date'
          ? date.iso
          : text
    }
    setErrors(issues)
    if (first) {
      first.focus()
      return
    }
    if (product) {
      r.kind ||= 'product'
      r.active ||= 'yes'
      if (r.kind === 'service') r.opening = 0
    }
    if (hasOpeningCurrency) {
      r.currency ||= 'TRY'
      r.openingRate = r.currency === 'TRY' ? 1 : r.openingRate
      r.foreignOpening = r.opening || 0
      r.opening = rnd(r.foreignOpening * (r.openingRate ?? 1))
    }
    const issue = validate(table, r)
    if (issue) return setProblem(issue)
    if (onCreate) {
      const result = put(table, r)
      if (result) onCreate(result)
    } else commit(table, r, (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'more')
  }
  function field(k: string) {
    if (
      (k === 'openingRate' && values.currency === 'TRY') ||
      (k === 'opening' && values.kind === 'service')
    )
      return null
    const label = labels[table]?.[k] || names[k]
    const required = k === 'openingRate' || items.some((item) => item.key === k && item.required)
    const common = { name: k, label, required, value: values[k], error: errors[k] }
    const options =
      controls[k] ||
      (k === 'currency'
        ? fx.codes
        : refs[k]
          ? choices(k === 'asset' && table === 'amortization-entries' ? 'intangible-assets' : refs[k])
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
      return (
        <AutoGrowTextarea
          key={k}
          {...common}
          {...(k === 'note' && { 'aria-label': label, label: undefined })}
          full={k === 'note'}
          fieldWidth={k === 'note' ? undefined : 'medium'}
          onChange={(e) => update(k, e.target.value)}
        />
      )
    if (k === 'date')
      return (
        <DateInput
          key={k}
          {...common}
          {...date.input}
          fieldWidth="small"
          onChange={(text, iso) => {
            date.input.onChange(text, iso)
            update(k, text)
          }}
        />
      )
    if (numeric.includes(k)) {
      const signed = k === 'opening' || (k === 'amount' && table === 'bank-reconciliations')
      const props = {
        ...common,
        fieldWidth: 'small' as const,
        precision: precision(k),
        min: signed ? -1e12 : 0,
        max: 1e12,
        onChange: (text: string) => update(k, text),
      }
      if (k === 'openingRate' || k === 'rate') return <DecimalInput key={k} {...props} min={0.000001} />
      if (k === 'tax') return <PercentageInput key={k} {...props} max={100} />
      if (k === 'qty' || (product && k === 'opening'))
        return <QuantityInput key={k} {...props} unit={values.unit} />
      const opening = hasOpeningCurrency && k === 'opening'
      return (
        <MoneyInput
          key={k}
          {...props}
          readOnly={billable && k === 'amount'}
          currency={opening ? values.currency : 'TRY'}
          hint={party && opening ? '+ alacak / − borç' : undefined}
        />
      )
    }
    return (
      <Input
        key={k}
        {...common}
        type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}
        fieldWidth={['name', 'email', 'iban'].includes(k) ? 'medium' : 'small'}
        onChange={(e) => update(k, e.target.value)}
      />
    )
  }
  const heading = record.id ? single(table) + ' · Düzenle' : 'Yeni ' + single(table)
  const back = returnTo || demoUrl(record.id ? pathFor(table, record.id) : table)
  // A financial input can reveal an error on blur, moving the button before mouseup.
  function keepActionInPlace(e: MouseEvent) {
    if (document.activeElement?.matches('input:invalid')) e.preventDefault()
  }
  const action = (
    <Button
      type="submit"
      form="simple-form"
      variant="primary"
      icon="check"
      onMouseDown={keepActionInPlace}
    >
      {record.id ? 'Güncelle' : 'Oluştur'}
    </Button>
  )
  const alert = problem && <Alert tone="danger">{problem}</Alert>
  if (onClose)
    return (
      <Modal
        open
        title={heading}
        onClose={onClose}
        footer={
          <>
            <Button onClick={onClose} onMouseDown={keepActionInPlace}>
              İptal
            </Button>
            {action}
          </>
        }
      >
        <Form
          id="simple-form"
          layout="vertical"
          noValidate
          onChange={(e) => e.stopPropagation()}
          onSubmit={submit}
        >
          <Grid variant="wrap">{items.map(({ key }) => field(key))}</Grid>
          {alert}
        </Form>
      </Modal>
    )
  const columns: Section[][] = sections[table] ?? [[[single(table), items.map(({ key }) => key)]]]
  return (
    <>
      <PageHeader
        title={heading}
        actions={
          <LinkButton href={back} icon="arrow-left">
            Geri
          </LinkButton>
        }
      />
      <Form id="simple-form" noValidate onSubmit={submit} onChange={markDirty}>
        <Grid variant="wrap" className="mb">
          {columns.map((groups) => (
            <Stack key={groups[0][0]}>
              {groups.map(([title, rows]) => (
                <Card key={title} title={title} aria-label={title}>
                  <Stack>
                    {rows.map((row) => (
                      <Grid key={row} variant="wrap">
                        {row.split(' ').map(field)}
                      </Grid>
                    ))}
                  </Stack>
                </Card>
              ))}
            </Stack>
          ))}
        </Grid>
        <Stack>
          {alert}
          <Stack variant="actions">
            {action}
            {!record.id && (
              <Button type="submit" value="more" onMouseDown={keepActionInPlace}>
                Oluştur ve yeni
              </Button>
            )}
            <LinkButton variant="ghost" href={back} onMouseDown={keepActionInPlace}>
              İptal
            </LinkButton>
          </Stack>
        </Stack>
      </Form>
    </>
  )
}
