import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, it, vi } from 'vitest'
import {
  DataTable,
  DefterProvider,
  type DataTableProps,
  type TableView,
  type TableHeaderActions,
  type TableSummary,
} from '../src/index.js'
import { csv } from '../src/utils.js'

vi.mock(import('../src/utils.js'), async (original) => ({ ...(await original()), csv: vi.fn() }))
beforeEach(() => vi.clearAllMocks())

const view: TableView = {
  q: '',
  sort: -1,
  dir: 1,
  page: 1,
  size: 2,
  expanded: false,
  from: '',
  to: '',
  filters: {},
}
const basic: DataTableProps<number> = {
  label: 'Hareketler',
  rows: [3, 1, 2],
  rowKey: String,
  columns: [
    { id: 'code', label: 'Kod', get: (n) => 'K-' + n },
    {
      id: 'sum',
      label: 'Tutar',
      numeric: true,
      get: Number,
      summary: (rows) => rows.reduce((sum, n) => sum + n, 0),
    },
  ],
}
function render(props: Partial<DataTableProps<number>> = {}) {
  return renderToStaticMarkup(<DataTable {...basic} {...props} />)
}
function body(html: string) {
  return html.split('<tbody>')[1].split('</tbody>')[0]
}
function header() {
  return vi.fn((_actions: TableHeaderActions<number>) => 'Başlık')
}

it('sunucunun sırasını ve yüklediği sayfayı korur, toplam ve denetimleri ayrı tutar', () => {
  const read = vi.fn(() => '1999-01-01')
  const match = vi.fn(() => false)
  const onRequest = vi.fn()
  const actions = header()
  const onOutput = vi.fn()
  const current = { ...view, page: 4, q: 'eşleşmez', sort: 1, from: '2022-04-10', filters: { x: '2' } }
  const html = render({
    rows: [3, 1],
    view: current,
    onViewChange: vi.fn(),
    search: read,
    date: read,
    filters: [{ key: 'x', label: 'Tür', options: ['2'], match }],
    server: { total: 1000000, onRequest },
    header: actions,
    onOutput,
  })
  expect(body(html)).toMatch(/K-3.*K-1/)
  expect(html).toContain('7–8 / 1000000')
  expect(html).toContain('Sayfa toplamı')
  expect(html).not.toContain('value="all"')
  expect(read).not.toHaveBeenCalled()
  expect(match).not.toHaveBeenCalled()
  expect(onRequest).not.toHaveBeenCalled()
  actions.mock.calls[0][0].exportCsv()
  expect(csv).toHaveBeenCalledWith('Hareketler', [
    ['Kod', 'Tutar'],
    ['K-3', 3],
    ['K-1', 1],
  ])
  expect(onOutput).toHaveBeenCalledWith(
    expect.objectContaining({
      kind: 'csv',
      scope: 'page',
      rowKeys: ['3', '1'],
      columnIds: ['code', 'sum'],
      total: 1000000,
      server: true,
    }),
  )
})

it.each([
  { loading: true, expected: 'Yükleniyor' },
  { error: 'Bağlantı yok', expected: 'Bağlantı yok' },
])('sunucu durumunda eski sayfa dışarı aktarılmaz: $expected', ({ expected, ...server }) => {
  const actions = header()
  const html = render({ server: { total: 3, ...server }, header: actions })
  expect(html).toContain(expected)
  expect(html).not.toContain('K-3')
  expect(actions.mock.calls[0][0].canExportCsv).toBe(false)
  actions.mock.calls[0][0].exportCsv()
  expect(csv).not.toHaveBeenCalled()
})

it('tek sahip: görünüm, id sıralaması ve düzeni ilk değerlerden önce gelir; kayıp id başka sütuna düşmez', () => {
  const extra = { id: 'new', label: 'Yeni', get: (n: number) => 'Y-' + n }
  const columns = [extra, ...basic.columns]
  const state = {
    order: ['sum', 'old', 'sum', 'code'],
    hidden: ['code', 'old'],
    pinned: ['old'],
    widths: { sum: 3000, new: 2 },
  }
  const html = render({
    columns,
    view: { ...view, sortId: 'sum', sort: 0 },
    initialView: { ...view, q: 'eşleşmez' },
    initialColumnState: { hidden: ['sum'] },
    columnState: state,
  })
  expect(html).not.toMatch(/Kod|K-3|Sütunlar/)
  expect(html).toMatch(
    /aria-sort="ascending"[^>]*><button[^>]*>Tutar<svg.*<\/svg><\/button>.*Yeni<\/button>/,
  )
  expect(html).toContain('width:1000px')
  expect(html).toContain('width:80px')
  expect(body(html)).toMatch(/Y-1.*Y-2/)
  expect(body(html)).not.toContain('Y-3')
  expect(basic.rows).toEqual([3, 1, 2])
  const stale = render({ columns, initialView: { ...view, sortId: 'missing', sort: 0 } })
  expect(stale).not.toContain('aria-sort')
  expect(body(stale)).toMatch(/Y-3.*Y-1/)
})

it('eski indisler yinelenen veya kayıp indisleri eler, ilk sayısal sütunun toplamını korur', () => {
  const html = render({ initialColumnOrder: [1, 1, 9], hiddenColumns: [0], exportTotals: true })
  expect(html).not.toMatch(/K-3|Kod|Sütunlar/)
  expect(html).toMatch(/<tfoot>.*>6<\/td>/)
})

it('belirsiz kimliği reddeder ve nesne prototipiyle aynı isimdeki kimliği güvenle kullanır', () => {
  expect(() => render({ columns: [basic.columns[0], basic.columns[0]] })).toThrow(/Column.id/)
  const widths = { ['__proto__']: 112 }
  const html = render({
    columns: [
      { id: '__proto__', label: 'A', get: Number },
      { id: 'constructor', label: 'B', get: String },
    ],
    initialColumnState: { widths, hidden: ['constructor'] },
  })
  expect(html).toContain('width:112px')
  expect(html).not.toContain('>B</button>')
})

it('özet seçimi sayfanın dışında da içerir; render ve CSV ayrı kanallardır', () => {
  const actions = header()
  const summary = vi.fn((info: TableSummary<number>) => 'Adet ' + info.rows.length)
  const onOutput = vi.fn()
  const html = render({
    pageSize: 1,
    selectable: true,
    selectedKeys: ['1', '3'],
    renderSummary: summary,
    header: actions,
    initialColumnState: { pinned: ['sum'] },
    output: { csv: { totals: true } },
    onOutput,
  })
  expect(body(html)).toContain('K-3')
  expect(body(html)).not.toContain('K-1')
  expect(html).toContain('Adet 2')
  expect(summary).toHaveBeenCalledWith(
    expect.objectContaining({
      rows: [3, 1],
      selected: [3, 1],
      selectedKeys: ['1', '3'],
      pageRows: [3],
      total: 3,
      columnIds: ['sum', 'code'],
    }),
  )
  const api = actions.mock.calls[0][0]
  expect(api.selected).toEqual([3, 1])
  expect(api.canExportCsv).toBe(true)
  api.exportCsv()
  expect(csv).toHaveBeenCalledWith('Hareketler', [
    ['Tutar', 'Kod'],
    [3, 'K-3'],
    [1, 'K-1'],
    [4, 'Seçim toplamı'],
  ])
  expect(onOutput).toHaveBeenCalledWith(
    expect.objectContaining({ scope: 'selected', rowKeys: ['3', '1'], includesTotals: true }),
  )
})

it.each([
  { name: 'devre dışı', csv: false as const },
  { name: 'boş liste', csv: { columns: [] } },
  { name: 'gizli kimlik', csv: { columns: ['code'] } },
  { name: 'seçim yok', csv: { rows: 'selected' as const } },
  { name: 'yüklenmeyen filtreli veri', csv: { rows: 'filtered' as const } },
  { name: 'eksik seçim', csv: { rows: 'auto' as const }, selectedKeys: ['1', '42'] },
])('CSV kapsamı eksikse kayıt sızmaz: $name', ({ csv: policy, selectedKeys }) => {
  const actions = header()
  const onOutput = vi.fn()
  const html = render({
    server: { total: 100 },
    hiddenColumns: [0],
    output: { csv: policy, copy: false },
    selectable: true,
    selectedKeys,
    header: actions,
    onOutput,
  })
  expect(html).not.toContain('Kopyala')
  const api = actions.mock.calls[0][0]
  expect(api.canExportCsv).toBe(false)
  api.exportCsv()
  expect(csv).not.toHaveBeenCalled()
  expect(onOutput).not.toHaveBeenCalled()
})

it('CSV izin listesini görünür sırayla daraltır, formülleri metin yapar, sayısal eksiye dokunmaz', () => {
  const actions = header()
  const hidden = vi.fn(() => 'GİZLİ')
  const html = render({
    header: actions,
    pageSize: 1,
    columns: [
      { id: 'private', label: 'Özel', get: hidden, exportValue: hidden, summary: hidden },
      {
        id: 'text',
        label: '=Başlık',
        get: () => '<script>deneme</script>',
        exportValue: () => '\u200B +1',
        summary: () => '@özet',
      },
      { ...basic.columns[1], exportValue: (n) => -n },
    ],
    initialColumnState: { hidden: ['private'], order: ['sum', 'text'] },
    output: { csv: { rows: 'page', columns: ['text', 'private', 'sum'], totals: true } },
  })
  expect(html).toContain('&lt;script&gt;')
  actions.mock.calls[0][0].exportCsv()
  expect(csv).toHaveBeenCalledWith('Hareketler', [
    ['Tutar', "'=Başlık"],
    [-3, "'\u200B +1"],
    [3, "'@özet"],
  ])
  expect(hidden).not.toHaveBeenCalled()
})

it('görünür sütun yoksa sunucuda dahi satır hazırlığı, özel alanlar ve çıktılar çalışmaz', () => {
  const read = vi.fn(() => 'KAPALI')
  const html = render({
    server: { total: 99 },
    columnState: { hidden: ['sum', 'code'] },
    selectable: true,
    initialSelectedKeys: ['1'],
    rowKey: read,
    rowHref: read,
    header: read,
    above: read,
    openingLabel: read,
    renderSummary: read,
    onOutput: read,
    footer: 'KAPALI',
  })
  expect(read).not.toHaveBeenCalled()
  expect(html).toContain('Görünür sütun yok')
  expect(html).not.toMatch(/<table|KAPALI|K-1|CSV|Kopyala|Sütunlar/)
})

it('20.000 satırda varsayılan sayfa ve isteğe bağlı pencere sınırlı sayıda hücre hazırlar', () => {
  const rows = Array.from({ length: 20000 }, (_, i) => i)
  const get = vi.fn(String)
  const columns = [{ id: 'no', label: 'No', get }]
  const paged = render({ rows, columns })
  expect(body(paged).match(/<tr/g)).toHaveLength(25)
  expect(get).toHaveBeenCalledTimes(25)
  get.mockClear()
  const virtual = render({
    rows,
    columns,
    pageSize: 'all',
    virtualize: { height: 300, rowHeight: 40, overscan: 2 },
  })
  expect(virtual).toContain('aria-rowcount="20002"')
  expect(virtual).toContain('aria-rowindex="2"')
  expect(get.mock.calls.length).toBeLessThanOrEqual(13)
  expect(virtual).not.toContain('>19999</td>')
})

it('sağlayıcı mesajları ve yerel sıralama aynı görünümde uygulanır', () => {
  function localized(locale: string) {
    return renderToStaticMarkup(
      <DefterProvider locale={locale} messages={{ 'table.search': 'Arama adı' }}>
        <DataTable
          label="Ürün"
          rows={['İçecek', 'Izgara']}
          rowKey={String}
          columns={[{ id: 'name', label: 'Ad', get: String }]}
          initialView={{ ...view, sort: 0 }}
        />
      </DefterProvider>,
    )
  }
  expect(localized('tr-TR')).toContain('aria-label="Arama adı"')
  expect(body(localized('tr-TR'))).toMatch(/Izgara.*İçecek/)
  expect(body(localized('en-US'))).toMatch(/İçecek.*Izgara/)
})
