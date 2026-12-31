import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { DataTable, type TableActions } from '../src'
import { csv } from '../src/utils'

vi.mock(import('../src/utils'), async (original) => ({ ...(await original()), csv: vi.fn() }))

const table = {
  label: 'Kayıtlar',
  rows: ['Gizli kayıt'],
  rowKey: String,
  columns: [{ label: 'Kod', get: String }],
}

it('tüm sütunlar gizliyken kayıtları, özetleri ve özel işlemleri hazırlamaz', () => {
  const read = vi.fn(() => 'Gizli değer')
  const header = vi.fn(() => 'Özel işlem')
  const above = vi.fn(() => 'Üst bilgi')
  const html = renderToStaticMarkup(
    <DataTable
      {...table}
      columns={[...table.columns, { label: 'Tutar', get: read, opening: read, summary: read }]}
      hiddenColumns={[1, 0, 1, 99]}
      rowHref={read}
      openingLabel={read}
      selectable
      header={header}
      above={above}
      footer="Alt bilgi"
    />,
  )
  expect(read).not.toHaveBeenCalled()
  expect(header).not.toHaveBeenCalled()
  expect(above).not.toHaveBeenCalled()
  expect(html).toContain('Görünür sütun yok')
  expect(html).not.toMatch(/<table|Gizli|Alt bilgi|Sütunlar|Kopyala|CSV/)
})

it.each([
  { mode: 'Başlangıç', props: { initialHiddenColumns: [0] } },
  { mode: 'Kontrollü görünürlük', props: { hiddenColumns: [0], onHiddenChange: vi.fn() } },
  { mode: 'Kontrollü düzen', props: { hiddenColumns: [0], onColumnLayoutChange: vi.fn() } },
])('$mode: gizli tek sütun düzenleyiciyle geri açılabilir, çıktı sunulmaz', ({ props }) => {
  const html = renderToStaticMarkup(<DataTable {...table} {...props} />)
  expect(html).not.toMatch(/<table|Gizli kayıt|Kopyala|CSV/)
  expect(html).toContain('Görünür sütun yok')
  expect(html).toContain('Sütunlar')
})

it('tanımlı sütun yoksa düzenleyici veya boş liste işlemi göstermez', () => {
  const html = renderToStaticMarkup(
    <DataTable {...table} rows={[]} columns={[]} emptyAction="Kayıt ekle" />,
  )
  expect(html).toContain('Görünür sütun yok')
  expect(html).not.toMatch(/Sütunlar|Kayıt ekle|Kopyala|CSV/)
})

it('tek görünür sütunun değerlerini ve toplamını hem tabloda hem CSV’de korur', () => {
  const header = vi.fn((_actions: TableActions<string>) => 'Özel işlem')
  const html = renderToStaticMarkup(
    <DataTable
      {...table}
      columns={[...table.columns, { label: 'Tutar', get: () => 0, summary: () => 5 }]}
      hiddenColumns={[0]}
      header={header}
      exportTotals
    />,
  )
  expect(html).toContain('Özel işlem')
  expect(html).toContain('Kopyala')
  expect(html).toMatch(/>0<\/td>.*<tfoot>.*>5<\/td>/)
  expect(html).not.toContain('Gizli kayıt')
  header.mock.calls[0][0].exportCsv()
  expect(csv).toHaveBeenCalledWith('Kayıtlar', [['Tutar'], [0], [5]])
})
