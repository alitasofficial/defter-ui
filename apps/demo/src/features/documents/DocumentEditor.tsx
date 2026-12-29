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
import { transactionMethod } from '../../domain/papers'
import {
  amountSum,
  calc,
  caption,
  decimal,
  inputNumber,
  norm,
  rnd,
  shiftDay,
  today,
  validDate,
} from '../../domain/values'
import type { Row } from '../../domain/types'
import { receiptNote } from '../records/actions'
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
  paperEntry = false,
}: {
  table: string
  record?: Partial<Row>
  paperEntry?: boolean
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
    accountReceipt = receipt && !paperEntry,
    invTable = receipt ? 'sales-invoices' : 'purchase-invoices'
  const isReturn = !!record.source && ['credit-notes', 'debit-notes'].includes(t)
  const startDate = record.date || today()
  const startParty = record.party || get(invTable, record.invoice)?.party || ''
  const startCode = hasFx ? record.currency || (receipt ? 'TRY' : fx.code(startParty)) : 'TRY'
  const back = returnTo || (paperEntry ? '/papers' : '/' + t + (editing ? '/view/' + record.id : ''))
  const heading = paperEntry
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
  const [manualRates, setManualRates] = useState<Record<string, string>>(() => ({
    ...(record.rate && { [startCode]: inputNumber(record.rate) }),
    ...(record.targetCurrency &&
      record.targetRate && {
        [record.targetCurrency]: inputNumber(record.targetRate),
      }),
  }))
  const [qtyField, setQty] = useState(inputNumber(record.qty ?? 1))
  const [discountField, setDiscount] = useState(inputNumber(record.globalDiscount ?? 0))
  const [lines, setLines] = useState(() => {
    const result = (record.lines || []).map((l) => draftLine(l, stock))
    while (result.length < (journal ? 2 : 1)) result.push(draftLine({}, stock))
    return result
  })
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'cash'>(() =>
    get(accountTable, record.bank)?.type === 'Kasa' ? 'cash' : 'bank',
  )
  const [endorse, setEndorse] = useState(paperEntry && !receipt && record.paperMode === 'endorse')
  const [selection, setSelection] = useState<PaperSelection>(() => ({
    items: paperEntry
      ? [newPaper(record.paperMode === 'Senet' ? 'Senet' : 'Çek', receipt ? '' : company.name)]
      : [],
    selected: endorse && typeof record.ciroId === 'string' ? [record.ciroId] : [],
  }))
  const [quick, setQuick] = useState('')
  const [error, setError] = useState('')
  const [attempted, setAttempted] = useState(false)
  const savedPapers = useRef(false)
  // The entry page, not a copied record or selected method, determines the transaction flow.
  const method = !paperEntry ? paymentMethod : endorse ? 'endorse' : selection.items[0].kind
  const currency = paperEntry
    ? 'TRY'
    : accountReceipt
      ? get(accountTable, doc.bank)?.currency || 'TRY'
      : doc.currency!
  const invoice = payment ? get(invTable, doc.invoice) : undefined
  const partyCurrency = accountReceipt && doc.party ? fx.code(doc.party) : currency
  const crossCurrency = currency !== partyCurrency
  const rateCodes = (crossCurrency ? [currency, partyCurrency] : [currency]).filter(
    (code) => code !== 'TRY',
  )
  function rateField(code: string) {
    const invoiceRate = !accountReceipt && invoice?.currency === code ? invoice.rate : undefined
    return manualRates[code] ?? inputNumber(invoiceRate ?? fx.rate(code, doc.date))
  }
  function exchangeRate(code: string) {
    if (code === 'TRY') return 1
    const value = decimal(rateField(code), 6)
    return value > 0 && value <= 1e6 ? value : NaN
  }
  const rate = exchangeRate(currency)
  const partyRate = crossCurrency ? exchangeRate(partyCurrency) : rate
  const discount = quote ? decimal(discountField || 0) : 0
  const qty = decimal(qtyField, 6)
  const papers = paperEntry ? chosenPapers(selection, method, rows('papers')) : []
  const patch = (values: Partial<Row>) => setDoc((d) => ({ ...d, ...values }))
  function available(r: Row) {
    return rnd(
      books.open(invTable, r) +
        (editing && record.invoice === r.id ? (record.applied ?? record.amount ?? 0) : 0),
    )
  }
  // Value the payment at the transaction rate, but settle the invoice at its book rate.
  const invoiceCurrency = invoice?.currency || 'TRY'
  const foreignInvoice =
    accountReceipt && invoice && invoiceCurrency === partyCurrency && partyCurrency !== 'TRY'
  const settleInPartyCurrency = foreignInvoice && crossCurrency
  const bookRate = invoice?.rate || 1
  const factor = invoice && !paperEntry && invoiceCurrency === currency ? bookRate : rate
  const open = invoice ? available(invoice) : 0
  const openUnits = foreignInvoice ? fx.openUnits(invoice, doc.id) : 0
  const fullAmount =
    foreignInvoice && !crossCurrency
      ? openUnits
      : settleInPartyCurrency && partyRate !== bookRate
        ? rnd((openUnits * partyRate) / rate)
        : rnd(open / factor)
  // Keep partial payments in their original unit. Only an automatic invoice amount follows the rate.
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>(() => {
    if (record.amount == null || (!editing && record.invoice)) return {}
    const original = currency === startCode ? record.foreignAmount : undefined
    return { [currency]: inputNumber(original ?? rnd(record.amount / rate)) }
  })
  const amountEdited = Object.values(amountDrafts).some(Boolean)
  const amountField =
    amountDrafts[currency] ?? (!amountEdited && invoice && fullAmount > 0 ? inputNumber(fullAmount) : '')
  const amount = !paperEntry
    ? decimal(amountField)
    : papers.length && papers.every((p) => (p.amount ?? 0) > 0)
      ? amountSum(papers, (x) => x.amount)
      : NaN
  const validAmount = amount > 0 && rate > 0
  const amountTRY = validAmount ? rnd(amount * rate) : NaN
  const inFull = invoice && amount === fullAmount
  // A full settlement clears the exact foreign balance, even if the bank rounded to cents.
  const converted =
    inFull && settleInPartyCurrency
      ? openUnits
      : validAmount && partyRate > 0
        ? rnd(amountTRY / partyRate)
        : NaN
  // Legacy receipts may lack a separate customer amount or use a different account
  // currency. Editing a note must not change the original invoice allocation.
  const keepOriginalFx =
    accountReceipt &&
    editing &&
    doc.bank === record.bank &&
    doc.party === record.party &&
    doc.invoice === record.invoice &&
    amountTRY === record.amount &&
    (startCode !== currency ||
      (crossCurrency &&
        record.targetAmount == null &&
        rate === (record.rate || fx.rate(currency, startDate)))) &&
    (!crossCurrency ||
      partyRate === ((partyCurrency === startCode && record.rate) || fx.rate(partyCurrency, startDate)))
  const applied = keepOriginalFx
    ? (record.applied ?? amountTRY)
    : inFull
      ? open
      : settleInPartyCurrency && partyRate !== bookRate
        ? rnd(converted * bookRate)
        : rnd(amount * factor)
  const partyAmount = partyCurrency === 'TRY' ? applied : crossCurrency ? converted : amount
  const validSettlement = validAmount && partyAmount > 0 && partyAmount <= 1e12
  const remaining = rnd(open - applied)
  // Rounding to the customer's currency must not hide an extra kuruş paid to the bank.
  const overpaid = foreignInvoice && !keepOriginalFx && amount > fullAmount
  const excess = invoice && validSettlement && (remaining < 0 || overpaid)
  const difference = overpaid ? rnd(amount - fullAmount) : Math.abs(remaining)
  const differenceText = (value: number) => (overpaid ? fx.show(value, currency) : money(value))
  const dueError =
    doc.due && doc.date && doc.due < doc.date ? dueLabel + ' belge tarihinden önce olamaz.' : undefined
  function changed() {
    setError('')
    markDirty()
  }
  function invoiceFields(next?: Row) {
    const autoNote = receipt && invoice && doc.description === receiptNote(invoice)
    return { invoice: next?.id || '', ...(autoNote && { description: receiptNote(next) }) }
  }
  function selectParty(id: string, created?: Row) {
    changed()
    patch({
      party: id,
      ...invoiceFields(),
      ...(!receipt && !(payment && amountEdited) && { currency: created?.currency || fx.code(id) }),
    })
    if (!paperEntry) return
    setSelection((s) => ({
      items: s.items.map((r) => (r.valueEdited ? r : { ...r, value: '' })),
      selected: s.selected.filter((key) => get('papers', key)?.party !== id),
    }))
  }
  function selectInvoice(id: string) {
    const r = get(invTable, id)
    if (!r) return patch(invoiceFields())
    patch({
      ...invoiceFields(r),
      party: r.party,
      ...(!receipt && !amountEdited && { currency: r.currency || 'TRY' }),
    })
    if (!paperEntry) {
      if (!amountEdited) setAmountDrafts({})
    } else if (selection.items.length === 1 && !selection.items[0].valueEdited)
      setSelection({
        ...selection,
        items: [{ ...selection.items[0], value: inputNumber(available(r)) }],
      })
  }
  function selectMethod(value: string) {
    if (!paperEntry) {
      if (value !== 'bank' && value !== 'cash') return
      setPaymentMethod(value)
      const match = (r: Row) => (r.type === 'Kasa') === (value === 'cash')
      const old = get(accountTable, doc.bank)
      patch({ bank: old && match(old) ? old.id : '' })
      return
    }
    setEndorse(!receipt && value === 'endorse')
    if ((value === 'Çek' || value === 'Senet') && selection.items.length === 1)
      setSelection({ ...selection, items: [{ ...selection.items[0], kind: value }] })
  }
  function bankField(which: 'bank' | 'toBank', label: string) {
    const account = doc[which]
    const options: Option[] = accountReceipt
      ? [
          ['', 'Hesap seçin…'],
          ...rows(accountTable).map((r): Option => [
            r.id,
            [caption(r), r.type === 'Kasa' ? 'Nakit' : 'Banka', r.currency || 'TRY'].join(' · '),
          ]),
        ]
      : choices(
          accountTable,
          'Hesap seçin…',
          (r) => transfer || (r.type === 'Kasa') === (method === 'cash'),
        )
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
            options={options}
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
      delete out.ciroId
      delete out.paperMode
      if (!out.date || !validDate(out.date) || !out.ref)
        throw Error('Geçerli bir tarih ve referans girin.')
      if (!dueLabel) delete out.due
      if (out.due && out.due < out.date) throw Error(dueLabel + ' belge tarihinden önce olamaz.')
      if (hasParty && !get('cariler', out.party)) throw Error('Listeden bir cari seçin.')
      if (hasFx) {
        if (!(rate > 0 && partyRate > 0)) throw Error('Kuru kontrol edin.')
        if (!keepOriginalFx) {
          out.currency = currency
          out.rate = rate
        }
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
        if (paperEntry) {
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
          if (!keepOriginalFx) out.foreignAmount = amount
          if (accountReceipt && !keepOriginalFx) {
            if (!validSettlement) throw Error('Cari tutarını ve kuru kontrol edin.')
            out.targetCurrency = crossCurrency ? partyCurrency : undefined
            out.targetRate = crossCurrency ? partyRate : undefined
            out.targetAmount = crossCurrency ? partyAmount : undefined
          }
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
  const methods: Option[] = paperEntry
    ? []
    : [
        ['bank', 'Banka'],
        ['cash', 'Nakit'],
      ]
  if (paperEntry) {
    // In a multi-document draft each row owns its kind. Never change the first row implicitly.
    if (selection.items.length > 1)
      methods.push([selection.items[0].kind, transactionMethod(selection.items)])
    else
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
  const partyBefore =
    accountReceipt && currentParty && rateCodes.length
      ? fx.native(currentParty.id, doc.date, doc.id)
      : undefined
  const quickTable = quick === 'party' ? 'cariler' : quick === 'item' ? itemTable : accountTable
  const description = {
    name: 'description',
    value: doc.description || '',
    placeholder: 'Belge açıklaması',
    maxLength: 2000,
    onChange: (e: ChangeEvent<HTMLTextAreaElement>) => patch({ description: e.target.value }),
  }
  const currencyFields = hasFx && !paperEntry && (
    <>
      {!salesInvoice && !accountReceipt && (
        <Select
          label="Para birimi"
          fieldWidth="small"
          options={fx.codes}
          value={currency}
          disabled={isReturn}
          onChange={(e) => patch({ currency: e.target.value })}
        />
      )}
      {rateCodes.map((code) => (
        <DecimalInput
          key={code}
          label={salesInvoice || accountReceipt ? 'Kur (' + code + ')' : 'Kur'}
          fieldWidth="small"
          unit={accountReceipt ? 'TL' : undefined}
          required
          precision={6}
          min={0.000001}
          max={1e6}
          value={rateField(code)}
          error={attempted && !rateField(code) ? 'Kur girin.' : undefined}
          readOnly={isReturn}
          onChange={(text) => setManualRates({ ...manualRates, [code]: text })}
        />
      ))}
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
            </Grid>
            {hasParty && (
              <Field
                label={'Cari (' + (purchase ? 'Tedarikçi' : 'Müşteri') + ')'}
                required
                full={salesInvoice}
                hint={
                  partyBefore != null
                    ? fx.balanceText(partyBefore, partyCurrency)
                    : currentParty && balance(books.party(currentParty.id))
                }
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
              <Grid variant="wrap" className={accountReceipt ? undefined : 'full'}>
                {payment && !accountReceipt && (
                  <Select
                    label="İşlem yöntemi"
                    fieldWidth="small"
                    required
                    options={methods}
                    value={method}
                    onChange={(e) => selectMethod(e.target.value)}
                  />
                )}
                {!paperEntry &&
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
                readOnly={paperEntry}
                min={0.01}
                max={1e12}
                error={
                  excess
                    ? 'Açık tutar ' + differenceText(difference) + ' aşıldı.'
                    : attempted && !paperEntry && !amountField
                      ? 'Tutar girin.'
                      : undefined
                }
                value={paperEntry ? (validAmount ? inputNumber(amount) : '') : amountField}
                placeholder={paperEntry ? '—' : '0,00'}
                onChange={(text) => setAmountDrafts({ ...amountDrafts, [currency]: text })}
              />
              {currencyFields}
            </Grid>
          </Card>
        )}
        {paperEntry && (
          <PaperInputs
            receipt={receipt}
            attempted={attempted}
            method={method}
            total={amount}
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
                  paperEntry ? 'Yöntem' : 'Hesap',
                  paperEntry
                    ? transactionMethod(papers, endorse)
                    : demo.label(accountTable, doc.bank) || 'Seçilmedi',
                ],
                ['Açık tutar', invoice && <AmountText value={open} format={money} />],
                [
                  receipt ? 'Tahsil edilecek' : 'Ödenecek',
                  accountReceipt && currency !== 'TRY' ? (
                    <AmountText value={amount} format={(v) => fx.show(v, currency)} />
                  ) : (
                    <AmountText value={amountTRY} format={money} />
                  ),
                ],
                [
                  'TL karşılığı',
                  accountReceipt && currency !== 'TRY' && partyCurrency !== 'TRY' && (
                    <AmountText value={amountTRY} format={money} />
                  ),
                ],
                [
                  'Cariye işlenecek',
                  crossCurrency && (
                    <AmountText
                      value={validSettlement ? partyAmount : NaN}
                      format={(v) => fx.show(v, partyCurrency)}
                    />
                  ),
                ],
                [
                  'İşlem sonrası cari bakiyesi',
                  partyBefore != null &&
                    (validSettlement
                      ? fx.balanceText(rnd(partyBefore - partyAmount), partyCurrency)
                      : '—'),
                ],
                [
                  'Faturaya işlenecek',
                  invoice && validSettlement && applied !== amountTRY && (
                    <AmountText value={applied} format={money} />
                  ),
                ],
                [
                  excess ? 'Aşan tutar' : 'Kalan',
                  invoice && (
                    <strong className={excess ? 'red' : undefined}>
                      <AmountText value={validSettlement ? difference : NaN} format={differenceText} />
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
              if (payment && !receipt && quick === 'bank')
                setPaymentMethod(r.type === 'Kasa' ? 'cash' : 'bank')
            }
            setQuick('')
          }}
        />
      )}
    </div>
  )
}
