import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { Combobox, DataTable, Field, Input, Stack } from '../src'

it('Field iç içe kontrole benzersiz kimlik, zorunluluk ve hata bilgisini aktarır', () => {
  const html = renderToStaticMarkup(
    <Field label="Kod" error="Kod gerekli" required full>
      <Stack variant="fields">
        <Input aria-describedby="help" />
      </Stack>
    </Field>,
  )
  const id = html.match(/<label for="([^"]+)"/)?.[1]
  expect(id).toBeTruthy()
  expect(html).toContain('class="field full invalid"')
  expect(html).toContain(`id="${id}"`)
  expect(html).toContain('required=""')
  expect(html).toContain('aria-invalid="true"')
  expect(html).toContain(`aria-describedby="help ${id}-message"`)
  expect(html).toContain(`id="${id}-message"`)
  expect(renderToStaticMarkup(<Input full />)).toContain('class="field full"')
})

it('salt okunur seçim gönderilirken devre dışı seçim form verisine katılmaz', () => {
  const props = {
    options: [['a', 'A']] as const,
    label: 'Cari',
    name: 'party',
    value: 'a',
    onChange: () => {},
  }
  const disabled = renderToStaticMarkup(<Combobox {...props} disabled />)
  const readOnly = renderToStaticMarkup(<Combobox {...props} readOnly />)
  expect(disabled.match(/<input [^>]*type="hidden"[^>]*>/)?.[0]).toContain('disabled=""')
  const hidden = readOnly.match(/<input [^>]*type="hidden"[^>]*>/)?.[0]
  expect(hidden).toContain('name="party"')
  expect(hidden).toContain('value="a"')
  expect(hidden).not.toContain('disabled')
  expect(readOnly).toMatch(/<input [^>]*role="combobox"[^>]*readonly=""/i)
  expect(readOnly).toMatch(/<button [^>]*disabled=""/)
})

it('sayısal sıfır hem satır bağlantısında hem seçim etiketinde korunur', () => {
  const html = renderToStaticMarkup(
    <DataTable
      label="Kayıt"
      rows={[0]}
      selectable
      rowKey={String}
      rowHref={() => '/records/0'}
      columns={[{ label: 'Kod', get: (code) => code, link: true }]}
    />,
  )
  expect(html).toContain('aria-label="Kaydı seç · 0"')
  expect(html).toMatch(/<a [^>]*href="\/records\/0"[^>]*>0<\/a>/)
})

it('tablo başlangıç ayarını kullanır, kontrollü görünümde ise dışarıdaki seçim önceliklidir', () => {
  const props = {
    rows: [1],
    label: 'Kayıt',
    columns: [
      { label: 'Kod', get: String },
      { label: 'Stok', get: Number },
    ],
    rowKey: String,
    initialHiddenColumns: [1],
  }
  const initial = renderToStaticMarkup(<DataTable {...props} />)
  expect(initial).toContain('Kod')
  expect(initial).not.toContain('Stok')
  expect(initial).toContain('Sütunlar')
  const controlled = renderToStaticMarkup(<DataTable {...props} hiddenColumns={[0]} />)
  expect(controlled).not.toContain('Kod')
  expect(controlled).toContain('Stok')
  expect(controlled).not.toContain('Sütunlar')
})

it('sütun sırası eski indisleri atar, eksikleri sona ekler ve sayısal değerleri korur', () => {
  const html = renderToStaticMarkup(
    <DataTable
      label="Stok"
      rows={[0]}
      rowKey={String}
      columns={[
        { label: 'Kod', get: String },
        { label: 'Ürün', get: () => 'Koli' },
        { label: 'Miktar', get: Number, summary: () => 0, opening: () => 5 },
      ]}
      initialHiddenColumns={[0]}
      initialColumnOrder={[2, 2, -1, 9]}
      openingLabel={() => 'Devir'}
    />,
  )
  expect(html).toMatch(/Miktar<\/button>.*Ürün<\/button>/)
  expect(html.match(/scope="col"/g)).toHaveLength(2)
  expect(html).toMatch(/opening-row.*>5<\/td>.*>Devir<\/td>/)
  expect(html).toMatch(/<tfoot>.*>0<\/td>.*>Toplam /)
})
