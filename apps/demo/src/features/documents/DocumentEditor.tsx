import {
  Alert,
  AmountText,
  AutoGrowTextarea,
  Button,
  Card,
  Checkbox,
  Combobox,
  DateInput,
  DecimalInput,
  Field,
  Form,
  Grid,
  InfoGrid,
  Input,
  LinkButton,
  MoneyInput,
  PageHeader,
  PercentageInput,
  QuantityInput,
  Select,
  Stack,
  type Option,
} from '@defter/ui'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useDemo } from '../../app/Demo'
import { accountTable, itemTable, newPaperTitle, single } from '../../domain/navigation'
import {
  amountSum,
  calc,
  decimal,
  inputNumber,
  norm,
  rnd,
  shiftDay,
  today,
  validDate,
} from '../../domain/values'
import type { Row } from '../../domain/types'
import SimpleForm from '../records/SimpleForm'
import { documentType, draftLine, readLines } from './lines'
import LineEditor from './LineEditor'
import { chosenPapers, newPaper, PaperInputs, savePapers, type PaperSelection } from './PaperInputs'

const infoTitles: Record<string, string> = {
  'sales-invoices': 'Fatura bilgileri',
  'journal-entries': 'Yevmiye bilgileri',
  receipts: 'İşlem bilgileri',
  payments: 'İşlem bilgileri',
  'inter-account-transfers': 'İşlem bilgileri',
}

export default function DocumentEditor({
  table: t,
  record = {},
}: {
  table: string
  record?: Partial<Row>
}) {
  const demo = useDemo()
  const { company, rows, get, choices, books, fx, commit, money, nextRef, fmt, balance } = demo
  const { returnTo, markDirty } = demo
  const {
    payment,
    transfer,
    trade,
    hasParty,
    stock,
    production,
    quote,
    journal,
    dueLabel,
    purchase,
    fx: hasFx,
    amountBased,
  } = documentType(t)
  const editing = !!record.id,
    salesInvoice = t === 'sales-invoices',
    receipt = t === 'receipts',
    invTable = receipt ? 'sales-invoices' : 'purchase-invoices'
  const isReturn = !!record.source && ['credit-notes', 'debit-notes'].includes(t)
  const fromPapers = !!record.fromPapers
  const startDate = record.date || today()
  const startParty = record.party || get(invTable, record.invoice)?.party || ''
  const startCode = hasFx ? record.currency || fx.code(startParty) : 'TRY'
  const startRate = record.rate || fx.rate(startCode, startDate)
  const back = returnTo || (fromPapers ? '/papers' : '/' + t + (editing ? '/view/' + record.id : ''))
  const heading = fromPapers
    ? newPaperTitle(!receipt)
    : editing
      ? single(t) + ' düzenle'
      : 'Yeni ' + single(t)
  const [doc, setDoc] = useState<Row>(() => ({
    id: '',
    ref: nextRef(t),
    ...record,
    date: startDate,
    party: startParty,
    currency: startCode,
    due: record.due ?? (t.endsWith('-invoices') ? startDate : ''),
  }))
  const [dateField, setDate] = useState(fmt(startDate))
  const [dueField, setDue] = useState(doc.due ? fmt(doc.due) : '')
  const [manualRates, setManualRates] = useState<Record<string, string>>(() =>
    record.rate ? { [startCode]: inputNumber(startRate) } : {},
  )
  const [qtyField, setQty] = useState(inputNumber(record.qty ?? 1))
  const [discountField, setDiscount] = useState(inputNumber(record.globalDiscount ?? 0))
  const [amountField, setAmount] = useState(
    inputNumber(
      record.foreignAmount ?? (record.amount == null ? undefined : rnd(record.amount / startRate)),
    ),
  )
  const [amountEdited, setAmountEdited] = useState(editing || (!!record.amount && !record.invoice))
  const [lines, setLines] = useState(() => {
    const result = (record.lines || []).map((l) => draftLine(l, stock))
    while (result.length < (journal ? 2 : 1)) result.push(draftLine({}, stock))
    return result
  })
  const [method, setMethod] = useState(
    record.paperMode || (get(accountTable, record.bank)?.type === 'Kasa' ? 'cash' : 'bank'),
  )
  const [selection, setSelection] = useState<PaperSelection>(() => ({
    items: [
      newPaper(record.paperMode === 'Senet' ? 'Senet' : 'Çek', receipt ? '' : company.name, amountField),
    ],
    selected: typeof record.ciroId === 'string' ? [record.ciroId] : [],
  }))
  const [quick, setQuick] = useState('')
  const [error, setError] = useState('')
  const [attempted, setAttempted] = useState(false)
  const savedPapers = useRef(false)
  const instrument = payment && !['cash', 'bank'].includes(method)
  const currency = instrument ? 'TRY' : doc.currency!
  const invoice = payment ? get(invTable, doc.invoice) : undefined
  const invoiceRate = invoice?.currency === currency ? invoice.rate : undefined
  const rateField = manualRates[currency] ?? inputNumber(invoiceRate ?? fx.rate(currency, doc.date))
  const rate = currency === 'TRY' ? 1 : decimal(rateField, 6)
  const discount = quote ? decimal(discountField || 0) : 0
  const qty = decimal(qtyField, 6)
  const papers = instrument ? chosenPapers(selection, method, rows('papers')) : []
  const amount = instrument ? amountSum(papers, (x) => x.amount) : decimal(amountField)
  const patch = (values: Partial<Row>) => setDoc((d) => ({ ...d, ...values }))
  function available(r: Row) {
    return rnd(
      books.open(invTable, r) +
        (editing && record.invoice === r.id ? (record.applied ?? record.amount ?? 0) : 0),
    )
  }
  const factor =
    invoice && (invoice.currency || 'TRY') === currency && !instrument ? invoice.rate || 1 : rate
  const open = invoice ? available(invoice) : 0
  const applied = invoice && amount === rnd(open / factor) ? open : rnd(amount * factor)
  const remaining = rnd(open - applied)
  const validAmount = amount > 0 && rate > 0 && rate <= 1e6 && papers.every((p) => (p.amount ?? 0) > 0)
  const amountTRY = validAmount ? rnd(amount * rate) : NaN
  const excess = invoice && validAmount && remaining < 0
  const dueError =
    doc.due && doc.date && doc.due < doc.date ? dueLabel + ' belge tarihinden önce olamaz.' : undefined
  function changed() {
    setError('')
    markDirty()
  }
  function selectParty(id: string, created?: Row) {
    changed()
    const currency = created?.currency || fx.code(id)
    const keepAmount = payment && amountEdited
    patch({ party: id, invoice: '', currency: keepAmount ? doc.currency : currency })
    if (payment && !amountEdited) setAmount('')
    setSelection((s) => ({
      ...s,
      selected: s.selected.filter((key) => get('papers', key)?.party !== id),
    }))
  }
  function selectInvoice(id: string) {
    const r = get(invTable, id)
    if (!r) return patch({ invoice: '' })
    const rate = r.rate || 1
    patch({ invoice: id, party: r.party, ...(!amountEdited && { currency: r.currency || 'TRY' }) })
    if (!amountEdited) setAmount(inputNumber(rnd(available(r) / rate)))
    if (selection.items.length === 1 && !selection.items[0].valueEdited)
      setSelection({
        ...selection,
        items: [{ ...selection.items[0], value: inputNumber(available(r)) }],
      })
  }
  function selectMethod(value: string) {
    setMethod(value)
    if (['bank', 'cash'].includes(value)) {
      const match = (r: Row) => (r.type === 'Kasa') === (value === 'cash')
      const old = get(accountTable, doc.bank)
      patch({ bank: old && match(old) ? old.id : '' })
    } else if (value !== 'endorse') {
      setSelection((s) => ({
        ...s,
        items: s.items.map((r, i) =>
          i
            ? r
            : {
                ...r,
                kind: value,
                value:
                  r.valueEdited || s.items.length > 1
                    ? r.value
                    : validAmount
                      ? inputNumber(amountTRY)
                      : '',
              },
        ),
      }))
    }
  }
  function bankField(which: 'bank' | 'toBank', label: string) {
    const account = doc[which]
    return (
      <Field
        label={label}
        required
        hint={account && 'Bakiye ' + money(books.bank(account))}
        error={
          attempted && !account
            ? 'Hesap seçin.'
            : which === 'toBank' && account && account === doc.bank
              ? 'Farklı bir giriş hesabı seçin.'
              : undefined
        }
      >
        <Stack variant="fields">
          <Select
            name={which}
            fieldWidth="medium"
            options={choices(
              accountTable,
              'Hesap seçin…',
              (r) => transfer || (r.type === 'Kasa') === (method === 'cash'),
            )}
            value={account || ''}
            onChange={(e) => patch({ [which]: e.target.value })}
          />
          <Button
            icon="plus"
            aria-label={'Yeni banka veya kasa hesabı · ' + label}
            onClick={() => setQuick(which)}
          />
        </Stack>
      </Field>
    )
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (e.target !== e.currentTarget || savedPapers.current) return
    const more = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'more'
    setAttempted(true)
    if (!e.currentTarget.checkValidity()) {
      setError('Eksik veya hatalı alanları kontrol edin.')
      e.currentTarget.querySelector<HTMLElement>(':invalid')?.focus()
      return
    }
    setError('')
    try {
      const out: Row = { ...doc, ref: doc.ref?.trim(), description: doc.description?.trim() || '' }
      delete out.fromPapers
      delete out.ciroId
      delete out.paperMode
      if (!out.date || !validDate(out.date) || !out.ref)
        throw Error('Geçerli bir tarih ve referans girin.')
      if (!dueLabel) delete out.due
      if (out.due && out.due < out.date) throw Error(dueLabel + ' belge tarihinden önce olamaz.')
      if (hasParty && !get('cariler', out.party)) throw Error('Listeden bir cari seçin.')
      if (hasFx) {
        if (!(rate > 0 && rate <= 1e6)) throw Error('Kuru kontrol edin.')
        out.currency = currency
        out.rate = rate
      } else {
        delete out.currency
        delete out.rate
      }
      if (quote) {
        if (!(discount >= 0 && discount <= 100)) throw Error('Genel iskonto 0 ile 100 arasında olmalı.')
        out.globalDiscount = discount
        out.documentTitle ||= 'Teklif'
        out.quoteState ||= 'Taslak'
      }
      if (payment || transfer) {
        if (out.invoice && (!invoice || invoice.party !== out.party))
          throw Error('Seçilen fatura bu cariye ait değil.')
        if (payment && (invoice || out.sourceTable === invTable)) {
          out.source = invoice?.id
          out.sourceTable = invoice ? invTable : undefined
        }
        if (excess) throw Error('Tutar faturanın açık bakiyesini aşamaz.')
        if (instrument) {
          savePapers(demo, t, out, method, selection, more)
          savedPapers.current = true
          return
        }
        if (!get(accountTable, out.bank)) throw Error('Banka veya kasa hesabını seçin.')
        if (transfer && (!out.toBank || out.toBank === out.bank))
          throw Error('Farklı bir giriş hesabı seçin.')
        if (!(amount > 0)) throw Error('Geçerli bir tutar girin.')
        out.amount = amountTRY
        if (payment) {
          out.foreignAmount = amount
          out.applied = applied
          if (out.amount <= 0 || applied <= 0) throw Error('TL karşılığı sıfır olamaz.')
        }
      } else {
        if (production) {
          const product = get(itemTable, out.item)
          if (!product || product.kind === 'service' || !(qty > 0 && qty <= 1e9))
            throw Error('Üretilen ürünü ve miktarını kontrol edin.')
          out.unit = product.unit || 'Adet'
          out.qty = qty
        }
        if (
          t === 'inventory-transfers' &&
          (!norm(out.fromLocation) ||
            !norm(out.toLocation) ||
            norm(out.fromLocation) === norm(out.toLocation))
        )
          throw Error('İki farklı depo girin.')
        out.lines = readLines(t, lines, out.item || '', true)
        if (journal) {
          const debit = amountSum(out.lines, (l) => l.debit),
            credit = amountSum(out.lines, (l) => l.credit)
          if (!debit || debit !== credit || debit > 1e12)
            throw Error('Borç ve alacak toplamları eşit ve sıfırdan büyük olmalı.')
        } else {
          const total = calc(out.lines, discount)
          if (hasFx) out.foreignAmount = total.amount
          out.amount = rnd(total.amount * rate)
          out.tax = rnd(total.tax * rate)
          out.net = rnd(out.amount - out.tax)
          if (amountBased && !(out.amount > 0)) throw Error('Belge toplamı sıfırdan büyük olmalı.')
          if (!Number.isFinite(out.amount) || out.amount > 1e12)
            throw Error('Fiyat ve miktarları kontrol edin.')
        }
      }
      const problem = demo.validate(t, out)
      if (problem) throw Error(problem)
      commit(t, out, more)
    } catch (err) {
      setError((err as Error).message)
    }
  }
  const methods: Option[] = fromPapers
    ? []
    : [
        ['bank', 'Banka'],
        ['cash', 'Nakit'],
      ]
  if (!editing) {
    methods.push(
      ['Çek', receipt ? 'Çek' : 'Kendi çekimiz'],
      ['Senet', receipt ? 'Senet' : 'Kendi senedimiz'],
    )
    if (!receipt) methods.push(['endorse', 'Portföyden ciro'])
  }
  const invoiceOptions: Option[] = [
    ['', 'Faturaya bağlama'],
    ...rows(invTable)
      .filter((r) => r.party === doc.party && (available(r) > 0 || r.id === doc.invoice))
      .map((r): Option => [r.id, [r.ref, fmt(r.date), money(available(r))].join(' · ')]),
  ]
  const currentParty = get('cariler', doc.party)
  const quickTable = quick === 'party' ? 'cariler' : quick === 'item' ? itemTable : accountTable
  const description = {
    name: 'description',
    value: doc.description || '',
    placeholder: 'Belge açıklaması',
    maxLength: 2000,
    onChange: (e: ChangeEvent<HTMLTextAreaElement>) => patch({ description: e.target.value }),
  }
  const currencyFields = hasFx && !instrument && (
    <>
      {!salesInvoice && (
        <Select
          label="Para birimi"
          fieldWidth="small"
          options={fx.codes}
          value={currency}
          disabled={isReturn}
          onChange={(e) => patch({ currency: e.target.value })}
        />
      )}
      {currency !== 'TRY' && (
        <DecimalInput
          label={salesInvoice ? 'Kur (' + currency + ')' : 'Kur'}
          fieldWidth="small"
          required
          precision={6}
          min={0.000001}
          max={1e6}
          value={rateField}
          error={attempted && !rateField ? 'Kur girin.' : undefined}
          readOnly={isReturn}
          onChange={(text) => setManualRates({ ...manualRates, [currency]: text })}
        />
      )}
    </>
  )
  return (
    <div className="document-editor">
      <PageHeader
        title={heading}
        actions={
          <LinkButton icon="arrow-left" href={back}>
            Geri
          </LinkButton>
        }
      />
      <Form
        onSubmit={submit}
        noValidate
        onChange={(event) => {
          if (event.target.form === event.currentTarget) changed()
        }}
        className={journal ? 'journal' : ''}
      >
        <Card title={infoTitles[t] || 'Belge bilgileri'}>
          <Grid variant="wrap">
            <Grid variant="wrap" className="full">
              <DateInput
                label="Tarih"
                fieldWidth="small"
                name="date"
                showToday={false}
                value={dateField}
                required
                error={attempted && !dateField ? 'Tarih girin.' : undefined}
                onChange={(text, iso) => {
                  setDate(text)
                  if (!iso) return
                  if (doc.due === doc.date) {
                    patch({ date: iso, due: iso })
                    setDue(fmt(iso))
                  } else patch({ date: iso })
                }}
              />
              {dueLabel && (
                <Stack variant="fields">
                  <DateInput
                    label={dueLabel}
                    fieldWidth="small"
                    name="due"
                    showToday={false}
                    value={dueField}
                    error={dueError}
                    onChange={(text, iso) => {
                      setDue(text)
                      patch({ due: iso || '' })
                    }}
                  />
                  <Select
                    value=""
                    aria-label="Belge tarihine gün ekle"
                    disabled={!dateField}
                    options={[
                      ['', '+ gün'],
                      ['0', 'Aynı gün'],
                      ...[7, 14, 30, 45, 60, 90].map((n): Option => [n, '+' + n + ' gün']),
                    ]}
                    onChange={(e) => {
                      if (!e.target.value) return
                      const due = shiftDay(doc.date!, +e.target.value)
                      setDue(fmt(due))
                      patch({ due })
                    }}
                  />
                </Stack>
              )}
              <Input
                label="Referans"
                fieldWidth="small"
                name="ref"
                required
                value={doc.ref || ''}
                error={attempted && !doc.ref?.trim() ? 'Referans girin.' : undefined}
                maxLength={64}
                onChange={(e) => patch({ ref: e.target.value })}
              />
              {!salesInvoice && (trade || payment) && (
                <Select
                  label="Proje"
                  name="project"
                  fieldWidth="small"
                  options={choices('projects', 'Proje yok')}
                  value={doc.project || ''}
                  onChange={(e) => patch({ project: e.target.value })}
                />
              )}
            </Grid>
            {hasParty && (
              <Field
                label={'Cari (' + (purchase ? 'Tedarikçi' : 'Müşteri') + ')'}
                required
                full={salesInvoice}
                hint={currentParty && balance(books.party(currentParty.id))}
                error={attempted && !doc.party ? 'Listeden bir cari seçin.' : undefined}
              >
                <Stack variant="fields">
                  <Combobox
                    name="party"
                    fieldWidth="medium"
                    label=""
                    disabled={isReturn}
                    placeholder="Cari adı veya kodu…"
                    value={doc.party || ''}
                    onChange={(id) => selectParty(id)}
                    options={choices('cariler')}
                  />
                  {!isReturn && (
                    <Button icon="plus" aria-label="Yeni cari" onClick={() => setQuick('party')} />
                  )}
                </Stack>
              </Field>
            )}
            {payment && (
              <Select
                label={receipt ? 'Satış faturası' : 'Alış faturası'}
                fieldWidth="medium"
                name="invoice"
                value={doc.invoice || ''}
                options={invoiceOptions}
                onChange={(e) => selectInvoice(e.target.value)}
                disabled={!doc.party}
              />
            )}
            {t === 'inventory-transfers' && (
              <>
                <Input
                  label="Çıkış deposu"
                  fieldWidth="medium"
                  value={doc.fromLocation || ''}
                  required
                  error={attempted && !norm(doc.fromLocation) ? 'Çıkış deposu girin.' : undefined}
                  onChange={(e) => patch({ fromLocation: e.target.value })}
                  list="warehouses"
                />
                <Input
                  label="Giriş deposu"
                  fieldWidth="medium"
                  value={doc.toLocation || ''}
                  required
                  error={attempted && !norm(doc.toLocation) ? 'Giriş deposu girin.' : undefined}
                  onChange={(e) => patch({ toLocation: e.target.value })}
                  list="warehouses"
                />
                <datalist id="warehouses">
                  {rows('custom-inventory-locations').map((r) => (
                    <option key={r.id} value={r.name} />
                  ))}
                </datalist>
              </>
            )}
            {production && (
              <>
                <Stack variant="fields">
                  <Select
                    label="Üretilen ürün"
                    fieldWidth="medium"
                    value={doc.item || ''}
                    onChange={(e) => patch({ item: e.target.value })}
                    required
                    error={attempted && !doc.item ? 'Ürün seçin.' : undefined}
                    options={choices(itemTable, 'Ürün seçin…', (r) => r.kind !== 'service')}
                  />
                  <Button icon="plus" aria-label="Yeni ürün kartı" onClick={() => setQuick('item')} />
                </Stack>
                <QuantityInput
                  label="Üretim miktarı"
                  fieldWidth="small"
                  min={0.000001}
                  max={1e9}
                  value={qtyField}
                  required
                  error={attempted && !qtyField ? 'Miktar girin.' : undefined}
                  onChange={setQty}
                />
              </>
            )}
            {!payment && currencyFields}
            {!salesInvoice && <AutoGrowTextarea label="Açıklama" full {...description} />}
            {trade && (
              <details className="full" open={quote}>
                <summary>{quote ? 'Teklif ve proforma seçenekleri' : 'Belge notları'}</summary>
                <Grid variant="fields" className="mt">
                  {quote && (
                    <>
                      <Select
                        label="Belge başlığı"
                        options={['Teklif', 'Proforma']}
                        value={doc.documentTitle || 'Teklif'}
                        onChange={(e) => patch({ documentTitle: e.target.value })}
                      />
                      <Select
                        label="Durum"
                        value={doc.quoteState || 'Taslak'}
                        options={['Taslak', 'Gönderildi', 'Kabul edildi', 'Reddedildi']}
                        onChange={(e) => patch({ quoteState: e.target.value })}
                      />
                      <PercentageInput
                        label="Genel iskonto"
                        fieldWidth="small"
                        min={0}
                        max={100}
                        value={discountField}
                        onChange={setDiscount}
                      />
                      <Input
                        label="Ödeme koşulları"
                        value={doc.paymentTerms || ''}
                        onChange={(e) => patch({ paymentTerms: e.target.value })}
                      />
                      <Input
                        label="Teslim koşulları"
                        value={doc.deliveryTerms || ''}
                        onChange={(e) => patch({ deliveryTerms: e.target.value })}
                      />
                      <AutoGrowTextarea
                        label="Genel şartlar"
                        value={doc.generalTerms || ''}
                        onChange={(e) => patch({ generalTerms: e.target.value })}
                      />
                      <Checkbox
                        label="Banka hesaplarını göster"
                        checked={!!doc.showBanks}
                        onChange={(e) => patch({ showBanks: e.target.checked })}
                      />
                    </>
                  )}
                  <AutoGrowTextarea
                    label="Alt not"
                    value={String(doc.footerNote || '')}
                    onChange={(e) => patch({ footerNote: e.target.value })}
                  />
                  <AutoGrowTextarea
                    label="İç not"
                    value={doc.internalNote || ''}
                    onChange={(e) => patch({ internalNote: e.target.value })}
                  />
                </Grid>
              </details>
            )}
          </Grid>
        </Card>
        {salesInvoice && (
          <Card title="Açıklama">
            <AutoGrowTextarea aria-label="Açıklama" full {...description} />
          </Card>
        )}
        {(payment || transfer) && (
          <Card
            title={transfer ? 'Transfer bilgileri' : receipt ? 'Tahsilat bilgileri' : 'Ödeme bilgileri'}
          >
            <Grid variant="wrap">
              <Grid variant="wrap" className="full">
                {payment && (
                  <Select
                    label="İşlem yöntemi"
                    fieldWidth="small"
                    required
                    options={methods}
                    value={method}
                    onChange={(e) => selectMethod(e.target.value)}
                  />
                )}
                {!instrument &&
                  bankField(
                    'bank',
                    transfer ? 'Çıkış hesabı' : receipt ? 'Tahsilat hesabı' : 'Ödeme hesabı',
                  )}
                {transfer && bankField('toBank', 'Giriş hesabı')}
              </Grid>
              <MoneyInput
                label={'Tutar (' + currency + ')'}
                name="amount"
                fieldWidth="small"
                currency={currency}
                showUnit={false}
                required
                readOnly={instrument}
                min={0.01}
                max={1e12}
                error={
                  excess
                    ? 'Açık tutar ' + money(-remaining) + ' aşıldı.'
                    : attempted && !instrument && !amountField
                      ? 'Tutar girin.'
                      : undefined
                }
                value={instrument ? inputNumber(amount) : amountField}
                onChange={(text) => {
                  setAmountEdited(!!text)
                  setAmount(text)
                }}
              />
              {currencyFields}
            </Grid>
          </Card>
        )}
        {instrument && (
          <PaperInputs
            receipt={receipt}
            attempted={attempted}
            method={method}
            selection={selection}
            update={(next) => {
              changed()
              setSelection(next)
            }}
            date={doc.date!}
            party={doc.party}
          />
        )}
        {(trade || journal) && (
          <LineEditor
            table={t}
            doc={doc}
            lines={lines}
            attempted={attempted}
            onChange={(next) => {
              changed()
              setLines(next)
            }}
            qty={qty}
            rate={rate}
            discount={discount}
          />
        )}
        {payment && (
          <Card title="İşlem özeti" aria-live="polite">
            <InfoGrid
              items={[
                [
                  instrument ? 'Yöntem' : 'Hesap',
                  instrument
                    ? method === 'endorse'
                      ? 'Ciro'
                      : method
                    : demo.label(accountTable, doc.bank) || 'Seçilmedi',
                ],
                ['Açık tutar', invoice && <AmountText value={open} format={money} />],
                [
                  receipt ? 'Tahsil edilecek' : 'Ödenecek',
                  <AmountText value={amountTRY} format={money} />,
                ],
                [
                  'Faturaya işlenecek',
                  invoice && validAmount && applied !== amountTRY && (
                    <AmountText value={applied} format={money} />
                  ),
                ],
                [
                  excess ? 'Aşan tutar' : 'Kalan',
                  invoice && (
                    <strong className={excess ? 'red' : undefined}>
                      <AmountText value={validAmount ? Math.abs(remaining) : NaN} format={money} />
                    </strong>
                  ),
                ],
              ]}
            />
          </Card>
        )}
        {error && (
          <div className="mb">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <Stack variant="actions">
          <Button type="submit" icon="check" variant="primary">
            {editing ? 'Güncelle' : 'Oluştur'}
          </Button>
          {!editing && (
            <Button type="submit" value="more">
              Oluştur ve yeni
            </Button>
          )}
          <LinkButton href={back} variant="ghost">
            İptal
          </LinkButton>
        </Stack>
      </Form>
      {quick && (
        <SimpleForm
          table={quickTable}
          onClose={() => setQuick('')}
          onCreate={(r) => {
            changed()
            if (quick === 'party') selectParty(r.id, r)
            else {
              patch({ [quick]: r.id })
              if (payment && quick === 'bank') setMethod(r.type === 'Kasa' ? 'cash' : 'bank')
            }
            setQuick('')
          }}
        />
      )}
    </div>
  )
}
