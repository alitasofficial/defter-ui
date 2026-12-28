import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button, Modal, Toast, type TableView } from '../components'
import { model } from '../domain/model'
import { fresh, readDatabase, storageKey, backupText } from '../domain/storage'
import { catalog, isDemoPage, parseRoute, pathFor, single, title } from '../domain/navigation'
import { today, uid } from '../domain/values'
import { moveKind } from '../domain/moves'
import { download } from '../domain/files'
import type { Company, Row } from '../domain/types'
import { useDisplayMode } from '../layout/useDisplayMode'
import { componentsUrl } from '../routes'

interface Confirmation {
  title: string
  body: ReactNode
  accept: string
  run: () => void
}
function demoRoute(path: string) {
  const route = parseRoute(path)
  const retired = Object.hasOwn(catalog, route.key) && !isDemoPage(route.key)
  return retired ? { ...parseRoute('summary-view'), redirectedFrom: path } : route
}
function readRoute() {
  const path = location.hash.slice(1) || location.pathname.slice(1)
  return demoRoute(path)
}
function useDemoState() {
  const [initial] = useState(readDatabase)
  const { mode, setMode } = useDisplayMode(initial.database.mode)
  const [database, setDatabase] = useState(initial.database)
  const [temporary, setTemporary] = useState(initial.temporary)
  const [previous, setPrevious] = useState<Company | null>(null)
  const [message, setMessage] = useState({ text: '', id: 0 })
  const [confirm, ask] = useState<Confirmation | null>(null)
  const [locationState, setLocationState] = useState(() => ({
    route: readRoute(),
    draft: undefined as Partial<Row> | undefined,
    revision: 0,
  }))
  const tableViews = useRef(new Map<string, TableView>())
  const { route, draft, revision } = locationState
  const company = database.companies.find((c) => c.id === database.active)!
  const data = useMemo(() => model(company), [company])

  useEffect(() => {
    if (initial.temporary) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(database))
      setTemporary(false)
    } catch {
      setTemporary(true)
    }
  }, [database, initial.temporary])
  useEffect(() => {
    const onHashChange = () => {
      const docs = componentsUrl(location.hash)
      if (docs) return location.replace(docs)
      setLocationState((last) => ({ route: readRoute(), draft: undefined, revision: last.revision + 1 }))
      ask(null)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  useEffect(() => {
    if (
      'redirectedFrom' in route &&
      route.redirectedFrom === (location.hash.slice(1) || location.pathname.slice(1))
    )
      history.replaceState(null, '', '#summary-view')
    document.title = title(route.key) + ' · ' + company.name + ' · Demo'
    document.body.dataset.print = company.name + '   ·   DEMO   /   ' + data.fmt(today())
  }, [company.name, data, route])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [revision])

  function go(path: string, draft?: Partial<Row>, replace = false) {
    // Bookmarks saved by older versions of the demo may still point to the design system.
    const docs = componentsUrl(path)
    if (docs) return location.assign(docs)
    const hash = '#' + path
    if (location.hash !== hash) {
      if (replace) history.replaceState(null, '', hash)
      else history.pushState(null, '', hash)
    }
    ask(null)
    setLocationState((last) => ({ route: demoRoute(path), draft, revision: last.revision + 1 }))
  }
  function toast(text: string) {
    setMessage((m) => ({ text, id: m.id + 1 }))
  }
  function switchCompany(id: string, added?: Company) {
    setDatabase((db) => ({
      ...db,
      active: id,
      companies: added ? [...db.companies, added] : db.companies,
    }))
    setPrevious(null)
    go('summary-view')
  }
  function replaceCompany(next: Company) {
    setDatabase((db) => ({ ...db, companies: db.companies.map((c) => (c.id === next.id ? next : c)) }))
  }
  function change(edit: (draft: Company) => void, log?: string, path = '') {
    const next = structuredClone(company)
    edit(next)
    if (log) {
      setPrevious(company)
      next.history.unshift({
        text: log,
        path,
        at: new Date().toISOString(),
        user: company.users[0].name,
      })
      next.history = next.history.slice(0, 300)
    }
    replaceCompany(next)
  }
  function undo() {
    if (!previous || previous.id !== company.id) return toast('Geri alınabilecek işlem yok.')
    replaceCompany(previous)
    setPrevious(null)
    go('summary-view')
    toast('Son değişiklik geri alındı.')
  }
  function reset() {
    ask({
      title: 'Demo verileri sıfırlansın mı?',
      body:
        company.name +
        ' için yaptığınız değişikliklerin yerini başlangıçtaki örnek kayıtlar alacak. Diğer şirketler etkilenmez.',
      accept: 'Sıfırla',
      run: () => {
        setPrevious(company)
        tableViews.current.clear()
        replaceCompany({ ...fresh(company.name), id: company.id })
        go('summary-view')
        toast('Örnek veriler geri yüklendi.')
      },
    })
  }
  function put(table: string, record: Row, customLabel?: string) {
    const problem = data.validate(table, record)
    if (problem) {
      toast(problem)
      return
    }
    const exists = data.get(table, record.id)
    const saved = { ...exists, ...record, id: record.id || uid() }
    const kind = table === 'contact-moves' ? moveKind(saved) : single(table)
    change(
      (c) => {
        const list = (c.tables[table] ??= [])
        if (exists) list[list.findIndex((r) => r.id === saved.id)] = saved
        else list.unshift(saved)
      },
      customLabel ||
        kind +
          ' · ' +
          (saved.ref || saved.name || saved.code || '') +
          (exists ? ' güncellendi' : ' oluşturuldu'),
      pathFor(table, saved.id),
    )
    return saved
  }
  function commit(table: string, record: Row, more = false) {
    const saved = put(table, record)
    if (!saved) return
    go(more ? table + '/new' : pathFor(table, saved.id))
    toast(temporary ? 'Yalnız bu sekmede saklanıyor.' : 'Demo kaydı kaydedildi.')
  }
  function remove(table: string, records: Row[], back = false) {
    for (const record of records) {
      const problem = data.deletionError(table, record)
      if (problem) return toast(problem)
    }
    const r = records[0],
      many = records.length > 1
    ask({
      title: many ? 'Toplu silme' : single(table) + ' silinsin mi?',
      body:
        (many ? records.length + ' demo kaydı' : r.ref || r.name || 'Bu kayıt') +
        ' yalnızca demo şirketinden kaldırılacak.',
      accept: 'Sil',
      run: () => {
        const ids = new Set(records.map((x) => x.id))
        change(
          (c) => {
            c.tables[table] = c.tables[table].filter((x) => !ids.has(x.id))
          },
          many ? 'Toplu silme' : single(table) + ' · ' + (r.ref || r.name || '') + ' silindi',
        )
        if (back) go(table)
        toast('Kayıt silindi. Profil menüsünden geri alabilirsiniz.')
      },
    })
  }
  function backup() {
    download(
      'Demo-' + company.name.replace(/[^\p{L}\d_-]/gu, '_') + '-' + today() + '.json',
      backupText(company),
    )
  }
  return {
    ...data,
    database,
    route,
    draft,
    revision,
    go,
    switchCompany,
    mode,
    setMode,
    temporary,
    change,
    undo,
    reset,
    put,
    commit,
    remove,
    backup,
    toast,
    message,
    ask,
    confirm,
    tableViews,
  }
}

type Demo = ReturnType<typeof useDemoState>
const Context = createContext<Demo | null>(null)
export function useDemo() {
  const value = useContext(Context)
  if (!value) throw new Error('DemoProvider gerekli')
  return value
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const state = useDemoState()
  const { message, confirm, ask, toast } = state
  return (
    <Context.Provider value={state}>
      {children}
      {confirm && (
        <Modal
          open
          title={confirm.title}
          onClose={() => ask(null)}
          footer={
            <>
              <Button onClick={() => ask(null)}>Vazgeç</Button>
              <Button
                variant="danger"
                onClick={() => {
                  ask(null)
                  confirm.run()
                }}
              >
                {confirm.accept}
              </Button>
            </>
          }
        >
          {confirm.body}
        </Modal>
      )}
      {message.text && (
        <Toast key={message.id} onClose={() => toast('')}>
          {message.text}
        </Toast>
      )}
    </Context.Provider>
  )
}

// Filters survive navigation to a document. Only column choices are saved in the backup.
export function useTableView(id: string, scope = '') {
  const { company, change, tableViews } = useDemo()
  const key = [company.id, id, scope].join('/')
  const [initialView] = useState(() => tableViews.current.get(key))
  return {
    hiddenColumns: company.preferences[id]?.hidden,
    onHiddenChange: (hidden: number[]) =>
      change((c) => {
        c.preferences[id] = { hidden, splitAmounts: true }
      }),
    initialView,
    onViewChange: (view: TableView) => {
      tableViews.current.set(key, view)
    },
  }
}
