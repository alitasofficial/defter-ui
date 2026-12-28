import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { Button, DataTable, Field, Form, Grid, Input, LinkButton, Sidebar, Stack } from '../src'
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
