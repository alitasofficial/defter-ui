import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  DataTable,
  DefterProvider,
  Stack,
  type Column,
  type TableView,
  type TableColumnState,
  type TableOutput,
} from '@defter/ui'
import '@defter/ui/styles.css'

const query = new URLSearchParams(location.search)
const rows = [
  { code: 'A-1', name: '=1\t2\r\n3', sum: -12, private: 'GİZLİ-1' },
  { code: 'B-2', name: 'Beta', sum: 34, private: 'GİZLİ-2' },
  { code: 'C-3', name: 'Gama', sum: 40, private: 'GİZLİ-3' },
]
type Row = (typeof rows)[number]
const columns: Column<Row>[] = [
  { id: 'code', label: 'Kod', get: (r) => r.code, width: 120, link: true },
  { id: 'name', label: 'Başlık', get: (r) => r.name, width: 200, minWidth: 104, maxWidth: 320 },
  {
    id: 'sum',
    label: 'Tutar',
    get: (r) => r.sum,
    width: 180,
    numeric: true,
    summary: (rows) => rows.reduce((s, row) => s + row.sum, 0),
  },
  { id: 'private', label: 'Özel', get: (r) => r.private },
]
const base = { label: 'Liste', rows, columns, rowKey: (r: Row) => r.code }
function report(event: TableOutput) {
  document.body.dataset.result = JSON.stringify(event)
  document.body.dataset.events = String(Number(document.body.dataset.events ?? 0) + 1)
}

function Server() {
  const [view, setView] = useState<TableView>({
    q: '',
    sort: -1,
    dir: 1,
    page: 3,
    size: 2,
    filters: {},
    expanded: false,
    from: '',
    to: '',
  })
  const [state, setState] = useState<'ready' | 'loading' | 'error'>('ready')
  const [requests, setRequests] = useState<TableView[]>([])
  const [selected, setSelected] = useState<string[]>([])
  return (
    <Stack>
      <Stack variant="actions">
        <Button onClick={() => setState('loading')}>Yükle</Button>
        <Button onClick={() => setState('error')}>Hata</Button>
        <Button onClick={() => setView({ ...view, page: 3 })}>Üçüncü sayfa</Button>
      </Stack>
      <output data-testid="requests">{JSON.stringify(requests)}</output>
      <output data-testid="selected">{selected.join(',')}</output>
      <DataTable
        label="Sunucudan"
        rows={[view.page * 2, view.page * 2 - 1]}
        rowKey={String}
        columns={[{ id: 'id', label: 'Numara', get: (row) => 'N-' + row, link: true }]}
        selectable
        selectedKeys={selected}
        onSelectionChange={setSelected}
        view={view}
        onViewChange={setView}
        onOutput={report}
        getToday={() => '2026-12-27'}
        server={{
          total: 100000,
          loading: state === 'loading',
          error: state === 'error' ? 'Sunucuya ulaşılamadı' : undefined,
          dateFilter: true,
          filters: [{ key: 'type', label: 'Tür', options: [['', 'Tümü'], 'Alış'] }],
          onRequest: (next) => {
            setRequests((previous) => [...previous, next])
            setState('ready')
          },
        }}
      />
    </Stack>
  )
}

function Columns() {
  const [next, setNext] = useState(false)
  const [state, setState] = useState<Partial<TableColumnState>>({
    order: ['old', 'code', 'name', 'sum', 'private'],
    hidden: ['old', 'private'],
  })
  useEffect(() => {
    const update = () => setNext(true)
    window.addEventListener('schema', update)
    return () => window.removeEventListener('schema', update)
  }, [])
  const changed: Column<Row>[] = [
    columns[2],
    { id: 'new', label: 'Yeni', get: (r) => 'Yeni-' + r.code },
    columns[0],
    columns[1],
  ]
  return (
    <Stack>
      <DataTable
        {...base}
        columns={next ? changed : columns}
        resizable
        pinnable
        columnState={state}
        onColumnStateChange={setState}
        onOutput={report}
      />
      <output data-testid="state" className="text-block">
        {JSON.stringify(state)}
      </output>
    </Stack>
  )
}

function Outputs() {
  const [keys, setKeys] = useState<string[]>([])
  const block = query.has('block')
  return (
    <DataTable
      {...base}
      selectable
      pageSize={2}
      selectedKeys={keys}
      onSelectionChange={setKeys}
      initialColumnState={{ order: ['sum', 'name', 'code'], hidden: ['private'] }}
      renderSummary={({ rows, selectedKeys }) =>
        'Özel özet · ' + rows.map((r) => r.code).join(',') + ' · ' + selectedKeys.length
      }
      above={() => 'Üst içerik'}
      onOutput={report}
      output={{
        csv: { columns: ['private', 'code', 'sum'], rows: 'filtered', totals: true },
        copy: { columns: ['private', 'name', 'sum'], rows: 'selected' },
        print: block ? false : { columns: ['private', 'code'], rows: 'page', totals: false },
      }}
    />
  )
}

function Guard() {
  const [hidden, setHidden] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const previous = useRef<() => void>(undefined)
  return (
    <Stack>
      <Button onClick={() => setHidden((v) => !v)}>Görünürlüğü değiştir</Button>
      <Button onClick={() => previous.current?.()}>Eski eylem</Button>
      <output data-testid="selected">{selected.join(',')}</output>
      <DataTable
        {...base}
        selectable
        selectedKeys={selected}
        onSelectionChange={setSelected}
        columnState={{ hidden: hidden ? columns.map((c) => c.id!) : ['private'] }}
        onOutput={report}
        header={({ exportCsv }) => (
          <Button
            onClick={() => {
              previous.current = exportCsv
            }}
          >
            Eylemi sakla
          </Button>
        )}
      />
    </Stack>
  )
}

const big = Array.from({ length: 20000 }, (_, i) => i + 1)
function Virtual() {
  return (
    <DataTable
      label="Büyük liste"
      rows={big}
      rowKey={String}
      pageSize="all"
      rowHref={query.has('focus') ? (n) => '/record/' + n : undefined}
      columns={[{ id: 'number', label: 'Sıra', get: (n) => 'Satır ' + n, link: true }]}
      virtualize={{ height: 234, rowHeight: 40, overscan: 3 }}
      output={{ print: false }}
    />
  )
}

function Legacy() {
  const [layout, setLayout] = useState({ hidden: [3], order: [0, 1, 2] })
  return (
    <Stack>
      <DataTable
        {...base}
        hiddenColumns={layout.hidden}
        columnOrder={layout.order}
        onColumnLayoutChange={setLayout}
        selectable="toggle"
        pageSize={2}
      />
      <output data-testid="state" className="text-block">
        {JSON.stringify(layout)}
      </output>
    </Stack>
  )
}

const Example = query.has('server')
  ? Server
  : query.has('columns')
    ? Columns
    : query.has('virtual')
      ? Virtual
      : query.has('guard')
        ? Guard
        : query.has('legacy')
          ? Legacy
          : Outputs
createRoot(document.getElementById('root')!).render(
  <DefterProvider density={query.has('wide') ? 'wide' : 'classic'}>
    <Example />
  </DefterProvider>,
)
