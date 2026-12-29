import { decimal, inputNumber, taxPrecision, uid } from '../../domain/values'
import type { Line } from '../../domain/types'

export function documentType(table: string) {
  const payment = table === 'receipts' || table === 'payments',
    transfer = table === 'inter-account-transfers',
    journal = table === 'journal-entries'
  const production = table === 'production-orders',
    stock = production || table.startsWith('inventory-')
  const logistics = ['delivery-notes', 'goods-receipts'].includes(table)
  const purchase =
    table.startsWith('purchase-') || ['debit-notes', 'goods-receipts', 'payments'].includes(table)
  const trade = !payment && !transfer && !journal
  const hasParty = payment || (trade && !stock)
  const quote = table.endsWith('-quotes')
  const dueLabel = table.endsWith('-invoices')
    ? 'Vade tarihi'
    : quote
      ? 'Geçerlilik tarihi'
      : table.endsWith('-orders') && !production
        ? 'Teslim tarihi'
        : ''
  return {
    payment,
    transfer,
    journal,
    trade,
    hasParty,
    stock,
    logistics,
    production,
    purchase,
    quote,
    dueLabel,
    fx: hasParty && !logistics,
    amountBased: trade && !stock && !logistics,
  }
}
export function draftLine(line: Line = {}, stock = false) {
  return {
    key: uid(),
    description: line.description || '',
    item: line.item || '',
    unit: line.unit || 'Adet',
    qty: inputNumber(line.qty ?? 1),
    price: inputNumber(line.price),
    discount: inputNumber(line.discount ?? 0),
    tax: inputNumber(line.tax ?? (stock ? 0 : 20)),
    account: line.account || '',
    credit: inputNumber(line.credit || undefined),
    debit: inputNumber(line.debit || undefined),
    sourceLine: line.sourceLine,
  }
}
export type DraftLine = ReturnType<typeof draftLine>

export const lineLimits = {
  qty: { precision: 6, max: 1e9 },
  price: { precision: 6, max: 1e12 },
  discount: { precision: 2, max: 100 },
  tax: { precision: taxPrecision, max: 100 },
  debit: { precision: 2, max: 1e12 },
  credit: { precision: 2, max: 1e12 },
}

export function readLines(
  table: string,
  lines: DraftLine[],
  outputItem: string,
  validate = false,
): Line[] {
  const { journal, stock, logistics, amountBased, production } = documentType(table)
  return lines.map((d, i) => {
    const fail = (text: string) => {
      throw Error(i + 1 + '. satır · ' + text)
    }
    function numeric(key: keyof typeof lineLimits, title: string, required = false) {
      if (!required && !d[key]) return 0
      const { precision, max } = lineLimits[key]
      const n = decimal(d[key], precision)
      if (!Number.isFinite(n) || n > max || n < 0) {
        if (validate) fail(title + ' alanını kontrol edin.')
        // An unfinished draft must not contribute a zero to the preview or balancing action.
        return NaN
      }
      if (key === 'qty' && !n) {
        if (validate) fail('Sıfırdan büyük miktar girin.')
        return NaN
      }
      return n
    }
    const description = d.description.trim()
    if (journal) {
      const debit = numeric('debit', 'Borç'),
        credit = numeric('credit', 'Alacak')
      if (validate && !d.account) fail('Hesap seçin.')
      if (validate && debit > 0 === credit > 0) fail('Yalnızca borç veya alacak tarafına tutar girin.')
      return { account: d.account, description, debit, credit }
    }
    const qty = numeric('qty', 'Miktar', true),
      price = numeric('price', 'Birim fiyat', amountBased)
    if (validate) {
      if (!d.item && (stock || logistics)) fail('Stok ürünü seçin.')
      if (!d.item && !description) fail('Ürün seçin veya açıklama yazın.')
      if (production && d.item === outputItem) fail('Üretilen ürün tüketilen malzeme olamaz.')
      if (!d.unit.trim()) fail('Birim girin.')
    }
    return {
      item: d.item,
      description,
      qty,
      price,
      unit: d.unit.trim(),
      discount: numeric('discount', 'İskonto'),
      tax: numeric('tax', 'KDV'),
      sourceLine: d.sourceLine,
    }
  })
}
