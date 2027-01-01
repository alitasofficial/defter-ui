import { createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  AmountText,
  DateInput,
  DecimalInput,
  DefterProvider,
  Field,
  MoneyInput,
  NumberText,
  PercentageInput,
  QuantityInput,
} from '@defter/ui'
import { formatDecimal, parseDecimal, parseDecimalDraft } from '@defter/ui/utils'
import { dateText, parseDateInput } from '../src/financialValues.js'

describe('Yerel taslak ve kesin ondalık metin', () => {
  it('boş, yarım, hatalı ve fazla basamaklı taslakları sıfırdan ayırır', () => {
    const samples = {
      empty: [''],
      incomplete: ['-', '+', '12,', '1.', '12.34', '1.234.56'],
      invalid: [' ', '1.2,3', '1.23.456', '1234.567', '1 23', '1e5', '1,2,3', ',5', '∞', '--1'],
      tooManyDecimals: ['1,234', '0,000', '1.234,500'],
    }
    for (const [status, cases] of Object.entries(samples)) {
      for (const text of cases)
        expect(parseDecimalDraft(text), text).toMatchObject({ text, status, normalized: null })
    }
    expect(parseDecimalDraft('0')).toEqual({ text: '0', status: 'valid', normalized: '0' })
    expect(parseDecimalDraft(' -000,00 ').normalized).toBe('-0.00')
    expect(parseDecimalDraft('+001.234,50')).toEqual({
      text: '+001.234,50',
      status: 'valid',
      normalized: '1234.50',
    })
  })

  it('bir ayıracın anlamını hassasiyet, miktar veya diğer yerel biçim değiştirmez', () => {
    for (const precision of [0, 2, 6, 100]) {
      expect(parseDecimalDraft('1.234', { precision }).normalized).toBe('1234')
      expect(parseDecimalDraft('1,234', { precision, locale: 'en-US' }).normalized).toBe('1234')
    }
    expect(parseDecimalDraft('1.234', { locale: 'en-US' }).status).toBe('tooManyDecimals')
    expect(parseDecimalDraft('1,234.5').status).toBe('invalid')
    expect(parseDecimalDraft('1.234,5', { locale: 'en-US' }).status).toBe('invalid')
    expect(parseDecimalDraft('1,0', { precision: 0 }).status).toBe('tooManyDecimals')
    for (const precision of [-1, 0.5, 101, NaN, Infinity])
      expect(parseDecimalDraft('0', { precision })).toMatchObject({
        status: 'invalid',
        reason: 'configuration',
      })
  })

  it('parantez desteği isteğe bağlıdır; eksik, çift ve yasak eksi işaretini reddeder', () => {
    const options = { negativeDisplay: 'parentheses' } as const
    expect(parseDecimalDraft('(10,00)').status).toBe('invalid')
    expect(parseDecimalDraft('(1.234,00)', options).normalized).toBe('-1234.00')
    expect(parseDecimalDraft('-42', options).normalized).toBe('-42')
    for (const text of ['(', '(1', '(1,', '(1,23'])
      expect(parseDecimalDraft(text, options).status, text).toBe('incomplete')
    for (const text of ['()', '(-1)', '(+1)', '(1,)', '(1))', '-(1)', '((1))'])
      expect(parseDecimalDraft(text, options).status, text).toBe('invalid')
    for (const text of ['-1', '(1)', '-0,00'])
      expect(parseDecimalDraft(text, { ...options, allowNegative: false })).toMatchObject({
        status: 'invalid',
        reason: 'negative',
        normalized: null,
      })
  })

  it.each(['tr-TR', 'en-US'])(
    '%s: çok büyük, çok küçük ve negatif değerleri birebir geri okur',
    (locale) => {
      for (const negativeDisplay of ['minus', 'parentheses'] as const) {
        const options = { locale, negativeDisplay, precision: 100 }
        const values = [
          '-0.00',
          '0',
          '9007199254740993.0500',
          '-0.' + '0'.repeat(99) + '1',
          '9'.repeat(400) + '.' + '1234567890'.repeat(10),
        ]
        for (const value of values) {
          const text = formatDecimal(value, options)
          expect(parseDecimalDraft(text, options)).toEqual({ text, status: 'valid', normalized: value })
        }
        const tooLong = formatDecimal('1.' + '0'.repeat(101), options)
        expect(parseDecimalDraft(tooLong, options).status).toBe('tooManyDecimals')
      }
    },
  )

  it('alt ve üst sınırları metin üzerinde işaret, ölçek ve son basamağa göre karşılaştırır', () => {
    const options = {
      precision: 20,
      min: '-9007199254740993.00000000000000000001',
      max: '0.00000000000000000001',
    }
    expect(parseDecimalDraft('-9007199254740993,00000000000000000001', options).status).toBe('valid')
    expect(parseDecimalDraft('-9007199254740993,00000000000000000002', options)).toMatchObject({
      reason: 'min',
      normalized: null,
    })
    expect(parseDecimalDraft('0,00000000000000000001', options).status).toBe('valid')
    expect(parseDecimalDraft('0,00000000000000000002', options)).toMatchObject({
      reason: 'max',
      normalized: null,
    })
    expect(parseDecimalDraft('-0,00', { min: 0, max: '0.000' }).status).toBe('valid')
    expect(parseDecimalDraft('2,50', { min: '02.5000', max: 2.5 }).status).toBe('valid')
    expect(parseDecimalDraft('-0,0000002', { precision: 7, min: -1e-7 })).toMatchObject({
      reason: 'min',
    })
    for (const limits of [{ min: '1,00' }, { min: 2, max: 1 }, { max: Infinity }])
      expect(parseDecimalDraft('1', limits)).toMatchObject({
        status: 'invalid',
        reason: 'configuration',
      })
  })

  it('eski sayı dönüşü kayıplı değeri onaylamaz; metin API’si tüm basamakları korur', () => {
    expect(parseDecimal(' -1.234.567,89 ')).toBe(-1234567.89)
    expect(parseDecimal('+000,50')).toBe(0.5)
    expect(parseDecimal('-0,0')).toBe(-0)
    expect(parseDecimal('-1,234.56', 2, 'en-US')).toBe(-1234.56)
    for (const text of ['9007199254740993', '999999999999,123456', '9'.repeat(400)]) {
      expect(parseDecimal(text, 6)).toBeNaN()
      expect(parseDecimalDraft(text, { precision: 6 }).normalized).toBe(text.replace(',', '.'))
    }
    for (const text of ['', '-', '12,', '1,000', '1.23', '1e5']) expect(parseDecimal(text)).toBeNaN()
  })
})

describe('Metin gösterimi ve React sözleşmesi', () => {
  it('gösterim gerektiğinde sıfır ekler, basamak silmez veya yuvarlamaz', () => {
    expect(formatDecimal('-1234.50000', { currency: 'TRY', negativeDisplay: 'parentheses' })).toBe(
      '(1.234,50000 ₺)',
    )
    expect(formatDecimal('0000.00', { currency: 'USD', locale: 'en-US' })).toBe('$0.00')
    expect(formatDecimal('-1234', { currency: 'USD', currencyDisplay: 'code', locale: 'en-US' })).toBe(
      '-USD 1,234.00',
    )
    expect(formatDecimal('1234.5', { minimumFractionDigits: 3, useGrouping: false })).toBe('1234,500')
    expect(formatDecimal(-1.21e-22)).toBe('-0,' + '0'.repeat(21) + '121')
    expect(formatDecimal(1.23e25, { useGrouping: false })).toBe('123' + '0'.repeat(23))
    for (const invalid of [null, undefined, '', '1e-2', '1,23', '1.', 'NaN', NaN, Infinity])
      expect(formatDecimal(invalid)).toBe('—')
  })

  it('SSR: eski sayı biçimi, özel biçimleyici ve yüksek hassasiyetli metin birlikte çalışır', () => {
    const html = renderToStaticMarkup(
      <>
        <AmountText value={-1500.123} currency="EUR" />
        <AmountText value={12} format={(n) => n.toFixed(1) + ' TL'} />
        <AmountText value="9007199254740993.0500" />
        <NumberText value="-0.0000000000000000000001000" negativeDisplay="parentheses" />
        <NumberText value={null} />
      </>,
    )
    for (const text of [
      '-1.500,123 EUR',
      '12.0 TL',
      '9.007.199.254.740.993,0500 ₺',
      '(0,0000000000000000000001000)',
      '—',
    ])
      expect(html).toContain('>' + text + '<')
  })

  it('SSR: sağlayıcı, kullanım türü, yerel döviz ve açık hassasiyet öncelik sırasına uyar', () => {
    const html = renderToStaticMarkup(
      <DefterProvider
        locale="en-US"
        defaults={{
          MoneyInput: { currency: 'JPY', decimals: 3, currencyDecimals: { JPY: 0 } },
          DateInput: { placeholder: 'Due' },
        }}
      >
        <MoneyInput value="" readOnly />
        <MoneyInput currency="USD" value="" readOnly />
        <MoneyInput usage="unitPrice" value="" readOnly />
        <MoneyInput currencyDecimals={{ JPY: 4 }} value="" readOnly />
        <MoneyInput precision={1} currencyDecimals={{ JPY: 4 }} value="" readOnly />
        <DateInput value="" readOnly />
        <DateInput value="" placeholder="Custom" readOnly />
        <AmountText value="1234" />
        <AmountText value="-1234.5670" currency="USD" negativeDisplay="parentheses" />
        <NumberText value="1234.005" />
      </DefterProvider>,
    )
    expect([...html.matchAll(/placeholder="([^"]+)"/g)].map((m) => m[1])).toEqual([
      '0',
      '0.000',
      '0.000000',
      '0.0000',
      '0.0',
      'Due',
      'Custom',
    ])
    expect(html).toContain('>¥1,234<')
    expect(html).toContain('>($1,234.5670)<')
    expect(html).toContain('>1,234.005<')
  })

  it.each([MoneyInput, DecimalInput, QuantityInput, PercentageInput, DateInput])(
    '%s: gerçek input ref türü, dış Field, açıklamalar ve zorunluluk korunur',
    (Control) => {
      const ref = createRef<HTMLInputElement>()
      const html = renderToStaticMarkup(
        <Field id="draft" label="Taslak" required hint="İpucu">
          <Control
            ref={ref}
            name="draft"
            value="12,"
            onChange={() => {}}
            aria-describedby="ext ext"
            error="Eksik"
          />
        </Field>,
      )
      expect(html).toContain('for="draft"')
      expect(html).toMatch(/<input [^>]*id="draft"[^>]*required=""/)
      expect(html).toContain('value="12,"')
      expect(html).toContain('aria-invalid="true"')
      expect(html).toContain('ext draft-message')
      expect(html).toContain('role="alert"')
      expect(html.match(/\bid="draft"/g)).toHaveLength(1)
    },
  )
})

it.each(['tr-TR', 'en-US'])(
  '%s: tarih ISO ile aynı günü taşır, geçersiz günü normalleştirmez',
  (locale) => {
    const en = locale === 'en-US'
    for (const text of [
      en ? '022924' : '290224',
      en ? '02292024' : '29022024',
      en ? '02/29/2024' : '29.02.2024',
      '2024-02-29',
    ])
      expect(parseDateInput(text, locale), text).toBe('2024-02-29')
    expect(parseDateInput('01022024', locale)).toBe(en ? '2024-01-02' : '2024-02-01')
    expect(dateText('2024-02-29', locale)).toBe(en ? '02/29/2024' : '29.02.2024')
    if (en) expect(parseDateInput('2/9/2024', locale)).toBe('2024-02-09')
    for (const text of [
      '2023-02-29',
      '2024-02-30',
      '0000-01-01',
      '01/01.24',
      '012',
      '',
      en ? '29/02/2024' : '02/29/2024',
    ])
      expect(parseDateInput(text, locale), text).toBeNull()
  },
)
