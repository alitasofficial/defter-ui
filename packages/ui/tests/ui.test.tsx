import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  AutoGrowTextarea,
  Button,
  Combobox,
  DataTable,
  DateRange,
  Field,
  Form,
  Grid,
  Input,
  MoneyInput,
  LinkButton,
  SearchInput,
  Select,
  Sidebar,
  Textarea,
  Stack,
  type ControlSize,
} from '../src'
import { Frame, Brand, DisplayModeMenu, HeaderSearch } from '../src/shell'
import { csvText, norm } from '../src/utils'

it('sunucuda yönlendirici veya tarayıcı olmadan form ve bağlantı üretir', () => {
  const html = renderToStaticMarkup(
    <Form>
      <Grid variant="fields">
        <Field label="Kod" id="code">
          <Input id="code" />
        </Field>
        <Input label="Ad" required />
      </Grid>
      <Stack variant="actions">
        <Button loading>Kaydet</Button>
        <LinkButton href="/list">Geri</LinkButton>
      </Stack>
    </Form>,
  )
  expect(html).toContain('for="code"')
  expect(html).toContain('disabled=""')
  expect(html).toContain('aria-busy="true"')
  expect(html).toContain('href="/list"')
})

it('otomatik açıklama tek satırda başlar ve normal metin alanının satır sayısını değiştirmez', () => {
  const html = renderToStaticMarkup(
    <AutoGrowTextarea id="note" label="Açıklama" size="small" defaultValue={'A\nB'} hint="Not" />,
  )
  expect(html).toContain('for="note"')
  expect(html).toContain('aria-describedby="note-message"')
  expect(html).toContain('rows="1"')
  expect(html).toContain('data-size="small"')
  expect(html).toContain('>A\nB</textarea>')
  const regular = renderToStaticMarkup(<Textarea rows={4} />)
  expect(regular).toContain('rows="4"')
  expect(regular).not.toContain('data-autogrow')
})

it('genişliği kontrol yüksekliğinden bağımsız olarak alanın tamamına uygular', () => {
  const html = renderToStaticMarkup(
    <Grid variant="wrap">
      <Input label="Kod" size="large" fieldWidth="small" />
      <Select fieldWidth="small" aria-label="Birim" options={['kg']} />
      <Combobox fieldWidth="medium" label="Cari" options={[]} value="" onChange={() => {}} />
      <MoneyInput label="Tutar" fieldWidth="medium" value="25" readOnly />
      <AutoGrowTextarea fieldWidth="medium" aria-label="Not" />
    </Grid>,
  )
  expect(html.match(/data-field-width="small"/g)).toHaveLength(2)
  expect(html.match(/data-field-width="medium"/g)).toHaveLength(3)
  expect(html).toContain('data-size="large"')
  expect(html).not.toMatch(/\sfieldwidth=/i)
})

it('kontrol boyutunu yerel HTML size değerinden ayırır', () => {
  const size: ControlSize = 'small'
  const html = renderToStaticMarkup(
    <>
      <Input />
      <Select options={[]} size="large" />
      <SearchInput label="Ara" size={size} />
      <Combobox label="Cari" options={[]} value="" onChange={() => {}} size="large" />
      <DateRange value={{ from: '', to: '' }} onChange={() => {}} size={size} />
      <Button variant="link" size={size}>
        Aç
      </Button>
      <Button variant="plain" size="large">
        Özel
      </Button>
    </>,
  )
  expect(html).toMatch(/<input [^>]*data-size="default"/)
  expect(html).toMatch(/<select [^>]*data-size="large"/)
  expect(html).toMatch(/<label class="searchbox[^"]*" data-size="small"/)
  expect(html).toContain('class="combobox" data-size="large"')
  expect(html.match(/<input [^>]*data-size="small"/g)).toHaveLength(2)
  expect(html).toMatch(/<button [^>]*data-size="small"/)
  expect(html).toMatch(/<button [^>]*data-size="large"/)
  expect(html).not.toMatch(/\ssize="/)
  expect(renderToStaticMarkup(<Input size={12} />)).toContain(' size="12"')
  expect(renderToStaticMarkup(<Select size={3} options={[]} />)).toContain(' size="3"')
})

it('yalnız simgeli veya yüklenen düğmeleri içerikli düğmelerden ayırır', () => {
  const html = renderToStaticMarkup(
    <>
      <Button icon="plus" aria-label="Ekle" />
      <Button loading aria-label="Yükleniyor" />
      <LinkButton icon="house" href="/" aria-label="Ana sayfa" />
      <Button icon="plus">{0}</Button>
      <Button loading>Kaydet</Button>
      <LinkButton icon="house" href="/">
        Ana sayfa
      </LinkButton>
      <Button icon="plus" variant="plain" aria-label="Özel" />
    </>,
  )
  expect(html.match(/<button [^>]*data-icon-only="true"/g)).toHaveLength(2)
  expect(html.match(/<a [^>]*data-icon-only="true"/g)).toHaveLength(1)
})

it('grupsuz öğeleri, sıfır sayacını ve etkin bağlantıyı korur, boş grubu göstermez', () => {
  const html = renderToStaticMarkup(
    <Sidebar
      label="Menü"
      activeHref="/list"
      items={[{ href: '/', icon: 'house', label: 'Ana sayfa' }]}
      groups={[
        { title: 'Boş', items: [] },
        { title: 'Kayıtlar', items: [{ href: '/list', icon: 'list', label: 'Liste', count: 0 }] },
      ]}
    />,
  )
  expect(html).not.toContain('Boş')
  expect(html).toContain('class="count">0')
  expect(html.match(/aria-current="page"/g)).toHaveLength(1)
  expect(html.indexOf('Ana sayfa')).toBeLessThan(html.indexOf('Kayıtlar'))
})

it('uygulama çerçevesi sabit üst alanı ve tek yan menüyü birlikte üretir', () => {
  const html = renderToStaticMarkup(
    <Frame
      navigationKey="home"
      header={
        <>
          <Brand name="Örnek" />
          <HeaderSearch aria-label="Ara" />
          <DisplayModeMenu mode="wide" setMode={() => {}} />
        </>
      }
      sidebar={{ label: 'Menü' }}
    >
      <h1>Ana sayfa</h1>
    </Frame>,
  )
  expect(html).toContain('Ferah')
  expect(html).toContain('id="rail"')
  expect(html.match(/<nav\b/g)).toHaveLength(1)
  expect(html).toContain('<main id="main">')
})

it('DataTable, yönlendirici olmadan da satır bağlantılarını ve sayı değerlerini gösterir', () => {
  const html = renderToStaticMarkup(
    <DataTable
      label="Örnek liste"
      rows={[{ id: 'a', name: 'Bir', value: 0 }]}
      columns={[
        { label: 'Ad', get: (r) => r.name, link: true },
        { label: 'Değer', get: (r) => r.value, numeric: true },
      ]}
      rowKey={(r) => r.id}
      rowHref={(r) => '/list/' + r.id}
    />,
  )
  expect(html).toContain('href="/list/a"')
  expect(html).toContain('>0</td>')
})

it('Türkçe aramayı ve güvenli CSV hücrelerini uygulamadan bağımsız hazırlar', () => {
  expect(norm(' IĞDIR İŞ ')).toBe('igdir is')
  expect(csvText([['=1+1', 'a"b', -3]])).toBe('\uFEFF"\'=1+1";"a""b";"-3"')
})
