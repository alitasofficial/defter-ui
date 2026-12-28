import { Button, Card, Input, Modal, Select, Stack, Table } from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import { itemTable } from '../../domain/navigation'
import { amountSum, calc, inputNumber, rnd, uid } from '../../domain/values'
import type { Row } from '../../domain/types'
import { documentType, draftLine, readLines, type DraftLine } from './lines'
import SimpleForm from '../records/SimpleForm'

interface Props {
  table: string
  doc: Partial<Row>
  lines: DraftLine[]
  onChange: (lines: DraftLine[]) => void
  rate: number
  discount: number
  qty: number
}
export default function LineEditor({ table, doc, lines, onChange, rate, discount, qty }: Props) {
  const { books, fx, money, quantities, choices, get, pricing, remaining } = useDemo()
  const [quick, setQuick] = useState(-1),
    [priceRow, setPriceRow] = useState(-1)
  const { purchase, production, stock, logistics, journal } = documentType(table)
  const isReturn = !!doc.source && ['credit-notes', 'debit-notes'].includes(table)
  const orig = isReturn ? get(doc.sourceTable!, doc.source) : undefined
  const available = orig ? remaining(table, orig, doc.id) : []
  const items = choices(
    itemTable,
    stock || logistics ? 'Ürün seçin…' : 'Ürün / serbest satır',
    (x) =>
      (x.active !== 'no' || lines.some((l) => l.item === x.id)) &&
      (!(stock || logistics) || x.kind !== 'service'),
  )
  const data = readLines(table, lines, doc.item || '')
  const totals = calc(data, discount)
  const savings = rnd(amountSum(data, (x) => rnd((x.qty || 0) * (x.price || 0))) - totals.net)
  const debit = amountSum(data, (l) => l.debit),
    credit = amountSum(data, (l) => l.credit),
    diff = rnd(debit - credit)
  const shown = (n: number) => fx.show(n, doc.currency)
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
    const index = data.findIndex((l) => !l.debit && !l.credit)
    const value = diff > 0 ? { credit: inputNumber(diff) } : { debit: inputNumber(-diff) }
    if (index === -1) onChange([...lines, { ...draftLine(), ...value }])
    else change(index, value)
  }
  function pick(i: number, product?: Row) {
    const d = lines[i]
    const amount = stock || purchase ? product?.cost : product?.price
    change(i, {
      item: product?.id || '',
      unit: product?.unit || 'Adet',
      tax: String(stock ? 0 : (product?.tax ?? 20)),
      price: inputNumber(amount == null ? undefined : rnd(amount / (rate || 1))),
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
              : [
                  'Ürün',
                  'Açıklama',
                  'Miktar',
                  'Birim',
                  'Birim fiyat',
                  'İsk. %',
                  'KDV %',
                  'Tutar (' + (doc.currency || 'TRY') + ')',
                  '',
                ]
            ).map((h, i) => (
              <span key={i}>{h}</span>
            ))}
          </div>
          {lines.map((d, i) => {
            const product = get(itemTable, d.item)
            const prefix = i + 1 + '. satır '
            function numeric(
              key: 'qty' | 'price' | 'discount' | 'tax' | 'debit' | 'credit',
              label: string,
            ) {
              return (
                <Input
                  aria-label={prefix + label}
                  label={label}
                  inputMode="decimal"
                  placeholder="0"
                  value={d[key]}
                  className="right"
                  readOnly={isReturn && key !== 'qty'}
                  onChange={(e) => change(i, { [key]: e.target.value })}
                />
              )
            }
            const desc = (
              <Input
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
                    <Input
                      label="Birim"
                      aria-label={prefix + 'Birim'}
                      value={d.unit}
                      readOnly={!!d.item || isReturn}
                      onChange={(e) => change(i, { unit: e.target.value })}
                    />
                    <div className="price-field">
                      {numeric('price', 'Birim fiyat')}
                      {product && !isReturn && (
                        <Button variant="link" type="button" onClick={() => setPriceRow(i)}>
                          Fiyatlar
                        </Button>
                      )}
                    </div>
                    {numeric('discount', 'İsk. %')}
                    {numeric('tax', 'KDV %')}
                    <span className="line-amount money">{shown(calc([data[i]], discount).amount)}</span>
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
              {money(debit)} / {money(credit)}
            </span>
          ) : (
            <>
              <span>
                {quantities(
                  data,
                  (x) => x.qty,
                  (x) => x.unit,
                ).replaceAll('\n', ' · ')}
              </span>
              <span>{shown(totals.amount)}</span>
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
                  Borç <b>{money(debit)}</b>
                </div>
                <div>
                  Alacak <b>{money(credit)}</b>
                </div>
                <strong className={diff ? 'red' : 'green'}>
                  {diff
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
                  Ara toplam <b>{shown(totals.net)}</b>
                </div>
                <div>
                  KDV <b>{shown(totals.tax)}</b>
                </div>
                <strong>
                  Genel toplam <b>{shown(totals.amount)}</b>
                </strong>
                {rate !== 1 && (
                  <div>
                    TL karşılığı <b>{money(rnd(totals.amount * rate))}</b>
                  </div>
                )}
                {production && (
                  <div>
                    Birim maliyeti <b>{qty ? money(rnd(totals.amount / qty)) : '—'}</b>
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
            fx.show(choice.price, choice.currency),
            <Button
              size="small"
              onClick={() => {
                change(priceRow, { price: inputNumber(rnd((choice.price * choice.rate) / (rate || 1))) })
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
