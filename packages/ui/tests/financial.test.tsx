import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Input, InputGroup } from '../src/components/fields'
import {
  AmountText,
  DateInput,
  MoneyInput,
  PercentageInput,
  QuantityInput,
} from '../src/components/financial'
import { parseDateInput, dateText } from '../src/financialValues'
import { parseDecimal } from '../src/utils'

describe('Türkçe sayı girişi', () => {
  it.each([2, 4, 6])('nokta %i basamak hassasiyette de binlik ayırıcıdır', (precision) => {
    expect(parseDecimal('1.234', precision)).toBe(1234)
    expect(parseDecimal(' -1.234.567,89 ', precision)).toBe(-1234567.89)
    expect(parseDecimal('+000,50', precision)).toBe(0.5)
  })
  it('eksik, hatalı veya hassasiyet kaybı olan değerleri yuvarlamaz', () => {
    expect(parseDecimal('1,234', 6)).toBe(1.234)
    for (const text of ['', '-', '1,', '1,234', '12.34', '1.23.456', '1.2,3', '1e5', '1 23', '∞']) {
      expect(parseDecimal(text), text).toBeNaN()
    }
    expect(parseDecimal('999999999999,123456', 6)).toBeNaN()
    expect(parseDecimal('9007199254740993', 0)).toBeNaN()
  })
  it('düzenleme metnini biçimlendirmez, birimi ve hata açıklamasını alana bağlar', () => {
    const html = renderToStaticMarkup(
      <>
        <MoneyInput id="money" label="Fiyat" value="2," error="Eksik" onChange={() => {}} />
        <QuantityInput label="Miktar" unit="kg" value="0,000001" onChange={() => {}} />
        <PercentageInput label="Oran" value="10" size="small" onChange={() => {}} />
        <AmountText value={-1500.123} currency="EUR" />
        <AmountText value={12} format={(n) => n + ' TL'} />
      </>,
    )
    expect(html).toContain('value="2,"')
    expect(html).toContain('aria-describedby="money-unit money-message"')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('id="money-unit">₺')
    expect(html).toContain('>kg<')
    expect(html).toContain('>%<')
    expect(html).toContain('data-size="small"')
    expect(html).toContain('-1.500,123 EUR')
    expect(html).toContain('12 TL')
  })
})

it('birleşik alan boyutu, ekleri, ipucunu ve dış açıklamayı birlikte korur', () => {
  const html = renderToStaticMarkup(
    <InputGroup prefix="SF-" suffix="TR" stretch>
      <Input id="doc" size="large" label="Belge" aria-describedby="external" hint="Numara" />
    </InputGroup>,
  )
  expect(html).toContain('for="doc"')
  expect(html).toContain('class="input-group" data-size="large" data-stretch="true"')
  expect(html).toContain('aria-describedby="doc-prefix doc-unit external doc-message"')
  expect(html).toContain('id="doc-message"')
})

it('birim alanının kimliğini ayırır ve salt okunur tutarı koduyla gösterir', () => {
  const html = renderToStaticMarkup(
    <>
      <QuantityInput
        id="qty"
        label="Miktar"
        unit={<Input aria-label="Birim" />}
        value="2"
        onChange={() => {}}
      />
      <MoneyInput id="total" label="Tutar" currencyDisplay="code" readOnly value="1.250,00" />
    </>,
  )
  expect(html.match(/id="qty"/g)).toHaveLength(1)
  expect(html).toContain('aria-label="Birim"')
  expect(html).toContain('id="total-unit">TRY')
  expect(html).toContain('readOnly=""')
  expect(html).toContain('value="1.250,00"')
})

it('hızlı tarih girişi takvim günlerini doğrular ve ISO ile aynı tarihi taşır', () => {
  for (const text of ['290224', '29022024', '29.02.2024', '29/02/24', '2024-02-29']) {
    expect(parseDateInput(text), text).toBe('2024-02-29')
  }
  for (const text of ['290223', '31.04.2026', '01/01.26', '2026-02-30', '0101', '']) {
    expect(parseDateInput(text), text).toBeNull()
  }
  expect(dateText('2024-02-29')).toBe('29.02.2024')
  const html = renderToStaticMarkup(<DateInput label="Vade" value="2902" onChange={() => {}} />)
  expect(html).toContain('value="2902"')
  expect(html).toContain('Bugün')
})
