import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  DataTable,
  DefterProvider,
  type Column,
  type TableColumnState,
  type TableOutput,
  type TableView,
} from '@defter/ui'
import '@defter/ui/styles.css'

const query = new URLSearchParams(location.search)
const rows = [
  { code: 'A', name: 'Ortak', private: 'ÖZEL-A' },
  { code: 'B', name: 'Ortak', private: 'ÖZEL-B' },
]
type Row = (typeof rows)[number]
const columns: Column<Row>[] = [
  { id: 'code', label: 'Kod', get: (row) => row.code },
  { id: 'name', label: 'Ad', get: (row) => row.name },
  { id: 'private', label: 'Özel', get: (row) => row.private },
]

function Outputs() {
  const [keys, setKeys] = useState<string[]>(query.has('selected') ? ['A'] : [])
  const [changes, setChanges] = useState<string[][]>([])
  const [outputs, setOutputs] = useState<TableOutput[]>([])
  const [layout, setLayout] = useState<Partial<TableColumnState>>({ hidden: ['private'] })
  const [reduced, setReduced] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const [data, setData] = useState(rows)
  useEffect(() => {
    // External updates can arrive even with a native modal open.
    const schema = () => setReduced((value) => !value)
    const restrict = () => setNarrow(true)
    const hide = () => setLayout((state) => ({ ...state, hidden: ['name', 'private'] }))
    window.addEventListener('schema', schema)
    window.addEventListener('restrict', restrict)
    window.addEventListener('hide', hide)
    return () => {
      window.removeEventListener('schema', schema)
      window.removeEventListener('restrict', restrict)
      window.removeEventListener('hide', hide)
    }
  }, [])
  return (
    <>
      <Button onClick={() => setKeys(['A'])}>A seç</Button>
      <Button onClick={() => setKeys(['B'])}>B seç</Button>
      <Button onClick={() => setData([{ ...rows[0], name: 'Değişti' }, rows[1]])}>Adı değiştir</Button>
      <output data-testid="changes">{JSON.stringify(changes)}</output>
      <output data-testid="outputs">{JSON.stringify(outputs)}</output>
      <output data-testid="policy">{narrow ? 'Dar' : 'Normal'}</output>
      <DataTable
        label="Kayıtlar"
        rows={data}
        rowKey={(row) => row.code}
        columns={reduced ? columns.slice(0, 2) : columns}
        columnState={layout}
        onColumnStateChange={setLayout}
        selectable="toggle"
        selectedKeys={keys}
        onSelectionChange={(next) => {
          setChanges((previous) => [...previous, next])
          if (!query.has('hold')) setKeys(next)
        }}
        output={{ copy: { columns: narrow ? ['code'] : query.has('same') ? ['name'] : undefined } }}
        onOutput={(event) => setOutputs((previous) => [...previous, event])}
      />
    </>
  )
}

const initial: TableView = {
  q: 'ürün',
  sort: 0,
  sortId: 'code',
  dir: -1,
  page: 2,
  size: 2,
  from: '',
  to: '',
  expanded: false,
  filters: { status: 'active' },
}

function Server() {
  const [view, setView] = useState(initial)
  const [changes, setChanges] = useState<TableView[]>([])
  const [requests, setRequests] = useState<TableView[]>([])
  const [state, setState] = useState<'ready' | 'loading' | 'error' | 'empty' | 'restored'>('ready')
  const hold = query.has('hold')
  return (
    <>
      <Button onClick={() => setState('loading')}>Bekle</Button>
      <Button onClick={() => setState('error')}>Hata</Button>
      <Button onClick={() => setState('empty')}>Son kaydı sil</Button>
      <Button onClick={() => setState('ready')}>Geri al</Button>
      <output data-testid="changes">{JSON.stringify(changes)}</output>
      <output data-testid="requests">{JSON.stringify(requests)}</output>
      <DataTable
        label="Sayfalı"
        rows={state === 'ready' ? ['C'] : state === 'restored' ? ['B', 'A'] : []}
        columns={[{ id: 'code', label: 'Kod', get: String }]}
        rowKey={String}
        initialView={initial}
        view={query.has('local') ? undefined : view}
        onViewChange={(next) => {
          setChanges((previous) => [...previous, next])
          if (!hold) setView(next)
        }}
        server={{
          total: state === 'ready' ? 3 : 2,
          loading: state === 'loading',
          error: state === 'error' ? 'İstek başarısız' : undefined,
          onRequest: (next) => {
            setRequests((previous) => [...previous, next])
            if (!hold) setState('restored')
          },
        }}
      />
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DefterProvider>{query.has('server') ? <Server /> : <Outputs />}</DefterProvider>
  </StrictMode>,
)
