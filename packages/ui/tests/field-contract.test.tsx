import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  DateInput,
  DecimalInput,
  Field,
  Input,
  InputGroup,
  MoneyInput,
  PercentageInput,
  QuantityInput,
  Select,
  Stack,
} from '../src'

it.each([MoneyInput, QuantityInput, PercentageInput, DecimalInput, DateInput])(
  '%s: üst alanın kimliği, yardım metni ve zorunluluğu denetime ulaşır',
  (Control) => {
    const html = renderToStaticMarkup(
      <Field label="Değer" required id="target" hint="Dış açıklama">
        <Stack variant="fields">
          <Control value="" onChange={() => {}} aria-describedby="external external" />
        </Stack>
      </Field>,
    )
    expect(html).toContain('<label for="target">')
    expect(html).toMatch(/<input [^>]*id="target"/)
    expect(html).toMatch(/<input [^>]*required=""/)
    expect(html).toContain('external target-message"')
    expect(html).toContain('id="target-message"')
    expect(html.match(/id="target"/g)).toHaveLength(1)
  },
)

it('tek denetimin açık kimliği etikete bağlanır, yerleşim kimliği denetime kopyalanmaz', () => {
  const html = renderToStaticMarkup(
    <>
      <Field label="Kur" required hint="Efektif">
        <MoneyInput id="rate" value="" onChange={() => {}} />
      </Field>
      <Field label="Ad" required>
        <Stack id="container">
          <Input />
        </Stack>
      </Field>
    </>,
  )
  expect(html).toContain('<label for="rate">')
  expect(html).toMatch(/<input [^>]*id="rate"[^>]*required=""/)
  expect(html).toContain('aria-describedby="rate-unit rate-message"')
  expect(html.match(/id="container"/g)).toHaveLength(1)
  expect(html).not.toContain('for="container"')
})

it('birim, ipucu ve kontrolün kendi hatası benzersiz ve bağlıdır', () => {
  const html = renderToStaticMarkup(
    <Field label="Bedel" id="amount" hint="Vergi dahil" required>
      <MoneyInput error="Eksik" value="1," onChange={() => {}} />
    </Field>,
  )
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  expect(new Set(ids).size).toBe(ids.length)
  const description = html.match(/aria-describedby="([^"]+)"/)?.[1].split(' ')
  expect(description).toHaveLength(3)
  for (const id of description ?? []) expect(ids).toContain(id)
  expect(html).toContain('aria-invalid="true"')
  expect(html).toContain('role="alert"')
})

it('etiketsiz yerleşimde iki bağımsız kontrol aynı kimliği veya birimi paylaşmaz', () => {
  const html = renderToStaticMarkup(
    <Field full>
      <MoneyInput aria-label="Lira" value="2" readOnly />
      <MoneyInput aria-label="Döviz" value="3" currency="EUR" readOnly />
    </Field>,
  )
  const ids = [...html.matchAll(/<input [^>]*\bid="([^"]+)"/g)].map((m) => m[1])
  expect(new Set(ids).size).toBe(2)
  for (const id of ids) expect(html).toContain('aria-describedby="' + id + '-unit"')
})

it('satır içi yalın kontroller paragrafı bölecek blok üretmez', () => {
  const html = renderToStaticMarkup(
    <p>
      <Input aria-label="Ad" />
      <Select aria-label="Ölçü" options={['m']} />
    </p>,
  )
  expect(html).not.toContain('<div')
})

it('aynı açıklama ve birim kimliği iki kere okunmaz', () => {
  const html = renderToStaticMarkup(
    <InputGroup suffix="kg">
      <Input id="weight" label="Miktar" aria-describedby="weight-unit weight-unit" />
    </InputGroup>,
  )
  expect(html).toContain('aria-describedby="weight-unit"')
})
