import {
  AmountText,
  AutoGrowTextarea,
  Button,
  Card,
  Combobox,
  Modal,
  MoneyInput,
  PercentageInput,
  QuantityInput,
  Select,
  Stack,
  Table,
} from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import { itemTable } from '../../domain/navigation'
import { amountSum, calc, decimal, inputNumber, rnd, uid } from '../../domain/values'
import type { Row } from '../../domain/types'
import { documentType, draftLine, lineLimits, readLines, type DraftLine } from './lines'
import SimpleForm from '../records/SimpleForm'

interface Props {
  table: string
  doc: Partial<Row>
  lines: DraftLine[]
  onChange: (lines: DraftLine[]) => void
  rate: number
  discount: number
  qty: number
  attempted: boolean
}
export default function LineEditor({
  table,
  doc,
  lines,
  onChange,
  rate,
  discount,
  qty,
  attempted,
}: Props) {
  const { books, fx, money, unitPrice, num, quantities, choices, rows, get, pricing, remaining } =
    useDemo()
  const [quick, setQuick] = useState(-1),
    [priceRow, setPriceRow] = useState(-1)
  const { purchase, production, stock, logistics, journal, amountBased } = documentType(table)
  const isReturn = !!doc.source && ['credit-notes', 'debit-notes'].includes(table)
  const orig = isReturn ? get(doc.sourceTable!, doc.source) : undefined
  const available = orig ? remaining(table, orig, doc.id) : []
  const currency = doc.currency || 'TRY'
  const rates = rows('tax-codes').map((row) => decimal(row.rate, lineLimits.tax.precision))
  const taxOptions = [...new Set(rates)]
    .filter((n) => n >= 0 && n <= lineLimits.tax.max)
    .sort((a, b) => a - b)
    .map((n) => [inputNumber(n), 'KDV %' + inputNumber(n)] as const)
  const items = choices(
    itemTable,
    stock || logistics ? 'Ürün seçin…' : 'Ürün / serbest satır',
    (x) =>
      (x.active !== 'no' || lines.some((l) => l.item === x.id)) &&
      (!(stock || logistics) || x.kind !== 'service'),
  )
  const data = readLines(table, lines, doc.item || '')
  const lineAmounts = data.map((line) =>
    [line.qty, line.price, line.discount, line.tax].every(Number.isFinite) &&
    discount >= 0 &&
    discount <= 100
      ? calc([line], discount).amount
      : null,
  )
  const totals = lineAmounts.includes(null) ? null : calc(data, discount)
  const savings = totals && rnd(amountSum(data, (x) => rnd((x.qty || 0) * (x.price || 0))) - totals.net)
  function journalSum(key: 'debit' | 'credit') {
    return data.some((line) => Number.isNaN(line[key])) ? NaN : amountSum(data, (line) => line[key])
  }
  const debit = journalSum('debit'),
    credit = journalSum('credit')
  const invalidEntry = !Number.isFinite(debit) || !Number.isFinite(credit)
  const conflicting = journal && data.some((l) => l.debit && l.credit)
  const diff = invalidEntry || conflicting ? null : rnd(debit - credit)
  const shown = (n?: number) => (n == null ? '—' : fx.show(n, doc.currency))
  const debitText = <AmountText value={debit} format={money} />
  const creditText = <AmountText value={credit} format={money} />
  const priceChoices = priceRow >= 0 ? pricing(table, doc.party, lines[priceRow]?.item, doc.id) : []
  function change(i: number, patch: Partial<DraftLine>) {
    onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  }
  function add(at: number, copy = false) {
    const next = [...lines]
    const line = copy ? { ...lines[at], key: uid() } : draftLine({}, stock)
    next.splice(at + 1, 0, line)
    onChange(next)
    requestAnimationFrame(() => document.getElementById('line-' + line.key)?.focus())
  }
  function balanceEntry() {
    if (!diff) return
    const index = lines.findIndex((l) => !l.debit && !l.credit)
    const value = diff > 0 ? { credit: inputNumber(diff) } : { debit: inputNumber(-diff) }
    if (index === -1) onChange([...lines, { ...draftLine(), ...value }])
    else change(index, value)
  }
  function priceText(amount?: number, sourceRate = 1) {
    const targetRate = rate || 1
    if (amount == null || sourceRate === targetRate) return inputNumber(amount)
    return inputNumber(rnd((amount * sourceRate) / targetRate))
  }
  function pick(i: number, product?: Row) {
    const d = lines[i]
    const amount = stock || purchase ? product?.cost : product?.price
    change(i, {
      item: product?.id || '',
      unit: product?.unit || 'Adet',
      tax: inputNumber(stock ? 0 : (product?.tax ?? 20)),
      price: priceText(amount),
      description:
        !d.description.trim() || d.description === get(itemTable, d.item)?.name
          ? product?.name || ''
          : d.description,
    })
  }
  return (
    <>
      <Card
        className="line-editor"
        padded={false}
        title={journal ? 'Yevmiye satırları' : production ? 'Tüketilen malzemeler' : 'Kalemler'}
      >
        <div className="editor-lines">
          <div className="line-grid editor-head" aria-hidden="true">
            {(journal
              ? ['Hesap', 'Açıklama', 'Borç', 'Alacak', '']
              : ['Ürün', 'Açıklama', 'Miktar', 'Birim fiyat', 'İskonto', 'KDV %', 'Satır toplamı', '']
            ).map((h, i) => (
              <span key={i}>{h}</span>
            ))}
          </div>
          {lines.map((d, i) => {
            const product = get(itemTable, d.item)
            const prefix = i + 1 + '. satır '
            const lineAmount = lineAmounts[i]
            function numeric(key: Exclude<keyof typeof lineLimits, 'tax'>, label: string) {
              const required = key === 'qty' || (key === 'price' && amountBased)
              const line = data[i]
              const props = {
                ...lineLimits[key],
                'aria-label': prefix + label,
                label,
                required,
                min: key === 'qty' ? 0.000001 : 0,
                error:
                  required && attempted && !d[key]
                    ? label + ' girin.'
                    : key === 'credit' && line.debit && line.credit
                      ? 'Aynı satıra hem borç hem alacak girilemez.'
                      : undefined,
                value: d[key],
                readOnly: isReturn && key !== 'qty',
                onChange: (text: string) => change(i, { [key]: text }),
              }
              if (key === 'qty') return <QuantityInput {...props} unit={d.unit} />
              if (key === 'discount') return <PercentageInput {...props} />
              return (
                <MoneyInput {...props} currency={currency} currencyDisplay="code" showUnit={!journal} />
              )
            }
            const desc = (
              <AutoGrowTextarea
                label="Açıklama"
                aria-label={prefix + 'Açıklama'}
                placeholder="Açıklama"
                value={d.description}
                onChange={(e) => change(i, { description: e.target.value })}
              />
            )
            return (
              <div className="line-grid editor-row" key={d.key}>
                {journal ? (
                  <>
                    <Select
                      id={'line-' + d.key}
                      label="Hesap"
                      aria-label={prefix + 'Hesap'}
                      required
                      error={attempted && !d.account ? 'Hesap seçin.' : undefined}
                      value={d.account}
                      options={['', ...books.accounts()]}
                      onChange={(e) => change(i, { account: e.target.value })}
                    />
                    {desc}
                    {numeric('debit', 'Borç')}
                    {numeric('credit', 'Alacak')}
                  </>
                ) : (
                  <>
                    <div className="line-product">
                      <Stack variant="fields">
                        <Select
                          label="Ürün"
                          id={'line-' + d.key}
                          disabled={isReturn}
                          aria-label={prefix + 'Ürün'}
                          required={stock || logistics}
                          error={
                            attempted && !d.item && (stock || logistics) ? 'Ürün seçin.' : undefined
                          }
                          value={d.item}
                          options={items}
                          onChange={(e) => pick(i, get(itemTable, e.target.value))}
                        />
                        {!isReturn && (
                          <Button icon="plus" aria-label="Yeni ürün" onClick={() => setQuick(i)} />
                        )}
                      </Stack>
                      {product && (
                        <small className="muted">
                          {isReturn
                            ? 'İade edilebilir ' + (available[d.sourceLine ?? 0] || 0)
                            : product.kind === 'service'
                              ? 'Hizmet'
                              : 'Stok ' + books.quantity(books.stock(product.id)) + ' ' + product.unit}
                        </small>
                      )}
                    </div>
                    {desc}
                    {numeric('qty', 'Miktar')}
                    <div className="price-field">
                      {numeric('price', 'Birim fiyat')}
                      {product && !isReturn && (
                        <div className="right">
                          <Button variant="link" onClick={() => setPriceRow(i)}>
                            Fiyatlar
                          </Button>
                        </div>
                      )}
                    </div>
                    {numeric('discount', 'İsk. %')}
                    <Combobox
                      label="KDV %"
                      aria-label={prefix + 'KDV %'}
                      inputMode="decimal"
                      placeholder="KDV yok"
                      allowCustomValue
                      options={taxOptions}
                      readOnly={isReturn}
                      value={d.tax}
                      onChange={(tax) => change(i, { tax })}
                      error={Number.isFinite(data[i].tax) ? undefined : 'Geçersiz KDV oranı.'}
                    />
                    <div className="line-amount">
                      <MoneyInput
                        label="Satır toplamı"
                        aria-label={prefix + 'Satır toplamı'}
                        currency={currency}
                        currencyDisplay="code"
                        value={lineAmount == null ? '' : num(lineAmount)}
                        placeholder="—"
                        readOnly
                        tabIndex={-1}
                      />
                    </div>
                  </>
                )}
                <div className="line-actions">
                  {!isReturn && (
                    <Button
                      variant="ghost"
                      title="Satırı çoğalt"
                      aria-label={prefix + 'Çoğalt'}
                      icon="copy"
                      onClick={() => add(i, true)}
                    />
                  )}
                  <Button
                    variant="ghost"
                    aria-label={prefix + 'Sil'}
                    title="Satırı sil"
                    icon="trash-2"
                    disabled={isReturn && lines.length === 1}
                    onClick={() =>
                      onChange(lines.length > 1 ? lines.filter((x) => x !== d) : [draftLine({}, stock)])
                    }
                  />
                </div>
              </div>
            )
          })}
        </div>
        <Stack className="editor-subtotal" variant="between">
          <strong>Toplam</strong>
          {journal ? (
            <span>
              {debitText} / {creditText}
            </span>
          ) : (
            <>
              <span>
                {data.every((line) => Number.isFinite(line.qty))
                  ? quantities(
                      data,
                      (x) => x.qty,
                      (x) => x.unit,
                    ).replaceAll('\n', ' · ')
                  : '—'}
              </span>
              <span>{shown(totals?.amount)}</span>
            </>
          )}
        </Stack>
        <div className="editor-end">
          <Stack variant="actions">
            {!isReturn && (
              <Button icon="plus" size="small" onClick={() => add(lines.length - 1)}>
                Satır ekle
              </Button>
            )}
            {journal && (
              <Button size="small" icon="scale" onClick={balanceEntry} disabled={!diff}>
                Dengele
              </Button>
            )}
          </Stack>
          <div className="editor-totals" aria-live="polite">
            {journal ? (
              <>
                <div>
                  Borç <b>{debitText}</b>
                </div>
                <div>
                  Alacak <b>{creditText}</b>
                </div>
                <strong className={diff || conflicting || invalidEntry ? 'red' : 'green'}>
                  {invalidEntry
                    ? 'Borç ve alacak tutarlarını kontrol edin.'
                    : conflicting
                      ? 'Borç ve alacağı ayrı satırlara girin.'
                      : diff
                        ? (diff > 0 ? 'Alacak eksik · ' : 'Borç eksik · ') + money(Math.abs(diff))
                        : debit
                          ? 'Dengede'
                          : money()}
                </strong>
              </>
            ) : (
              <>
                {!!savings && (
                  <div>
                    İndirim <b>{shown(savings)}</b>
                  </div>
                )}
                <div>
                  Ara toplam <b>{shown(totals?.net)}</b>
                </div>
                <div>
                  KDV <b>{shown(totals?.tax)}</b>
                </div>
                <strong>
                  Genel toplam <b>{shown(totals?.amount)}</b>
                </strong>
                {rate !== 1 && (
                  <div>
                    TL karşılığı{' '}
                    <b>{totals && rate > 0 && rate <= 1e6 ? money(rnd(totals.amount * rate)) : '—'}</b>
                  </div>
                )}
                {production && (
                  <div>
                    Birim maliyeti <b>{totals && qty ? money(rnd(totals.amount / qty)) : '—'}</b>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </Card>
      {quick >= 0 && (
        <SimpleForm
          table={itemTable}
          onClose={() => setQuick(-1)}
          onCreate={(x) => {
            pick(quick, x)
            setQuick(-1)
          }}
        />
      )}
      <Modal open={priceRow >= 0} title="Fiyatlar" onClose={() => setPriceRow(-1)}>
        <Table
          label="Fiyat seçenekleri"
          headers={['Kaynak', 'Fiyat', '']}
          numeric={[1, 2]}
          rows={priceChoices.map((choice) => [
            choice.title,
            unitPrice(choice.price, choice.currency),
            <Button
              size="small"
              onClick={() => {
                change(priceRow, { price: priceText(choice.price, choice.rate) })
                setPriceRow(-1)
              }}
            >
              Uygula
            </Button>,
          ])}
        />
      </Modal>
    </>
  )
}
