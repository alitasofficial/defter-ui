import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { Button, EditableRows, FieldWithAction, FilterBar, Input, Skeleton, SplitButton } from '../src'

it('eylemli alanda dış açıklamayı korur ve hatayı girişe bağlar', () => {
  const html = renderToStaticMarkup(
    <FieldWithAction
      id="code"
      label="Kod"
      aria-describedby="policy"
      required
      hint="İpucu"
      error="Kod eksik"
      action={<Button>Üret</Button>}
    />,
  )
  expect(html).toContain('for="code"')
  expect(html).toContain('aria-describedby="policy code-message"')
  expect(html).toContain('aria-invalid="true"')
  expect(html).toContain('id="code-message"')
  expect(html).not.toContain('İpucu')
})

it('asgari satır sayısında silmeyi kapatır, satır eklemeyi açık tutar', () => {
  const html = renderToStaticMarkup(
    <EditableRows
      label="Kalemler"
      rows={[{ id: 0 }]}
      rowKey={(row) => row.id}
      renderRow={(row) => <Input label="Kod" defaultValue={row.id} />}
      createRow={() => ({ id: 1 })}
      onChange={() => {}}
      minRows={1}
    />,
  )
  expect(html).toMatch(/<button[^>]+disabled=""[^>]+aria-label="Kalemler · 1. satırı sil"/)
  expect(html.match(/disabled=""/g)).toHaveLength(1)
  expect(html).toContain('Satır ekle')
})

it('beklerken birincil ve alternatif eylemlerin ikisini de kapatır', () => {
  const html = renderToStaticMarkup(
    <SplitButton
      label="Kaydet"
      onClick={() => {}}
      menuLabel="Diğer işlemler"
      items={[{ label: 'Kopyala', action: () => {} }]}
      loading
    />,
  )
  expect(html.match(/disabled=""/g)).toHaveLength(2)
  expect(html).toContain('aria-busy="true"')
  expect(html).toContain('aria-label="Diğer işlemler"')
})

it('filtrelerde sıfırlama isteğe bağlıdır, yer tutucular tek bir durum bildirir', () => {
  const html = renderToStaticMarkup(
    <FilterBar label="Arama" onApply={() => {}}>
      <Skeleton lines={4} label="Seçenekler yükleniyor" />
    </FilterBar>,
  )
  expect(html).toContain('type="submit"')
  expect(html).not.toContain('type="reset"')
  expect(html.match(/role="status"/g)).toHaveLength(1)
  expect(html.match(/<span aria-hidden="true"/g)).toHaveLength(4)
})
