import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  Accordion,
  DefterProvider,
  Field,
  FileInput,
  MultiSelect,
  PasswordInput,
  Progress,
  RadioGroup,
  Switch,
  VisuallyHidden,
  type ChoiceOption,
} from '../src/index.js'

const options: readonly ChoiceOption[] = [
  { value: 'lock', label: 'Kilitli', disabled: true },
  [0, 'Sıfır'],
  'Seçenek',
]

it('anahtarları doğal forma uygun metne çevirir; sıfırı, seçili değeri ve devre dışı seçeneği korur', () => {
  const html = renderToStaticMarkup(
    <RadioGroup
      name="mode"
      label="Görünüm"
      options={options}
      id="mode"
      hint="Tek seçim"
      defaultValue={0}
      required
    />,
  )
  expect(html).toContain('role="radiogroup"')
  expect(html).toContain('<legend>Görünüm')
  expect(html).toContain('aria-required="true"')
  const radios = html.match(/<input [^>]+>/g)!
  expect(radios).toHaveLength(3)
  expect(radios[0]).toContain('disabled=""')
  expect(radios[1]).toContain('id="mode"')
  expect(radios[1]).toContain('value="0"')
  expect(radios[1]).toContain('checked=""')
  for (const radio of radios) {
    expect(radio).toContain('type="radio"')
    expect(radio).toContain('name="mode"')
    expect(radio).toContain('required=""')
    expect(radio).toContain('aria-describedby="mode-message"')
  }
})

it('işaretlenmemiş kontrollü anahtara veya boş gruba sessizce değer atamaz', () => {
  const html = renderToStaticMarkup(
    <>
      <Switch name="notify" label="Bildirim" checked={false} onChange={() => {}} required />
      <RadioGroup name="mode" options={options} label="Görünüm" value={null} onChange={() => {}} />
    </>,
  )
  expect(html).toContain('role="switch"')
  expect(html).toContain('type="checkbox"')
  expect(html).not.toContain('checked=""')
})

it.each([
  <Switch key="switch" aria-describedby="ext ext" />,
  <PasswordInput key="password" aria-describedby="ext ext" />,
  <FileInput key="file" aria-describedby="ext ext" />,
  <MultiSelect key="multi" options={options} aria-describedby="ext ext" />,
  <RadioGroup key="group" name="group" options={options} aria-describedby="ext ext" />,
])('Field yalnız bir ana denetime kimlik verir ve dış açıklamayı kaybetmez: $key', (component) => {
  const html = renderToStaticMarkup(
    <Field id="target" label="Alan" required hint="İpucu" error="Hata">
      {component}
    </Field>,
  )
  expect(html).toContain('<label for="target">')
  expect(html.match(/\bid="target"/g)).toHaveLength(1)
  expect(html).toContain('role="alert"')
  expect(html).not.toContain('İpucu')
  const input = html.match(/<input [^>]*\bid="target"[^>]*>/)?.[0]
  expect(input).toContain('required=""')
  expect(input).toContain('aria-invalid="true"')
  expect(input).toContain('aria-describedby="ext target-message"')
})

it('çoklu seçim kapanınca seçenek DOM’u üretmez, yinelenenleri ayıklar ve kayıp seçenekleri silmez', () => {
  const html = renderToStaticMarkup(
    <MultiSelect
      id="many"
      label="Çoklu"
      name="tags"
      required
      form="document"
      options={[...options, ...Array.from({ length: 10000 }, (_, index) => 'Bölge ' + index)]}
      defaultValue={['0', 'lock', '0', 'kayip']}
    />,
  )
  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('aria-multiselectable="true"')
  expect(html).not.toContain('role="option"')
  expect(html).not.toContain('Bölge 9000')
  const hidden = html.match(/<input [^>]*type="hidden"[^>]*>/g)!
  expect(hidden).toHaveLength(3)
  expect(hidden.map((node) => node.match(/value="([^"]*)"/)?.[1])).toEqual(['0', 'lock', 'kayip'])
  for (const node of hidden) {
    expect(node).toContain('name="tags"')
    expect(node).toContain('form="document"')
  }
  const search = html.match(/<input [^>]*role="combobox"[^>]*>/)?.[0]
  expect(search).toContain('aria-required="true"')
  expect(search).not.toMatch(/ (required|name)=/)
  expect(html).not.toContain('Seçimi kaldır: Kilitli')
  expect(html).toContain('Seçimi kaldır: kayip')
})

it('parola ve dosya varsayılanları doğal girişte kalır, desteklenen boyutlar ve metinler sağlayıcıdan gelir', () => {
  const html = renderToStaticMarkup(
    <DefterProvider
      locale="en-US"
      defaults={{ Input: { size: 'large' }, Combobox: { size: 'small' } }}
      messages={{ 'password.show': 'Reveal', 'multi.remove': 'Remove' }}
    >
      <PasswordInput label="Secret" name="pass" />
      <FileInput label="Attachment" name="attachment" multiple accept=".pdf" disabled />
      <MultiSelect label="Tags" options={options} defaultValue={['0']} />
    </DefterProvider>,
  )
  expect(html).toContain('type="password"')
  expect(html).toMatch(/autocomplete="current-password"/i)
  expect(html).toContain('aria-label="Reveal"')
  expect(html).toContain('type="file"')
  expect(html).toContain('multiple=""')
  expect(html).toContain('accept=".pdf"')
  expect(html).toContain('disabled=""')
  expect(html).toContain('data-size="large"')
  expect(html).toContain('data-size="small"')
  expect(html).toContain('aria-label="Remove: Sıfır"')
})

it('akordeonda kapalı panelleri kaldırmaz; başlık, panel ve denetim kimlikleri benzersizdir', () => {
  const html = renderToStaticMarkup(
    <Accordion
      multiple
      id="notes"
      headingLevel={2}
      defaultValue={['one', 'three']}
      items={[
        { value: 'one', label: 'Bir', content: 'Alan 1' },
        { value: 'two', label: 'İki', content: <PasswordInput label="Parola" />, disabled: true },
        { value: 'three', label: 'Üç', content: 'Alan 3' },
      ]}
    />,
  )
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1])
  expect(new Set(ids).size).toBe(ids.length)
  for (const match of html.matchAll(/aria-(?:controls|labelledby)="([^"]+)"/g))
    expect(ids).toContain(match[1])
  expect(html.match(/<h2 /g)).toHaveLength(3)
  expect(html.match(/aria-expanded="true"/g)).toHaveLength(2)
  expect(html.match(/ hidden=""/g)).toHaveLength(1)
  expect(html).toContain('type="password"')
})

it('ilerleme sıfırını belirsiz değerden ayırır, görünür yüzdeyi dile göre biçimler', () => {
  const html = renderToStaticMarkup(
    <>
      <Progress label="Sıfır" id="zero" value={0} />
      <Progress label="Belirsiz" />
      <Progress label="Geçersiz" value={Number.NaN} />
      <Progress label="Sınır" value={12} max={10} />
      <Progress label="Hatalı üst sınır" value={1} max={0} />
      <Progress label="Yarım" value={1} max={2} />
      <DefterProvider locale="en-US">
        <Progress label="Half" value={1} max={2} />
      </DefterProvider>
    </>,
  )
  expect(html).toContain('for="zero"')
  const bars = html.match(/<progress [^>]+>/g)!
  expect(bars).toHaveLength(7)
  expect(bars[0]).toContain('value="0"')
  for (const bar of bars.slice(1, 5)) expect(bar).not.toContain('value=')
  expect(html).not.toContain('NaN')
  expect(html).toContain('%50')
  expect(html).toContain('50%')
})

it('yardımcı metni erişilebilirlik ağacından gizlemez', () => {
  const html = renderToStaticMarkup(
    <VisuallyHidden className="extra" id="meaning">
      İndir
    </VisuallyHidden>,
  )
  expect(html).toContain('class="df-visually-hidden extra"')
  expect(html).toContain('id="meaning"')
  expect(html).toContain('İndir')
  expect(html).not.toMatch(/aria-hidden| hidden[=>]/)
})
