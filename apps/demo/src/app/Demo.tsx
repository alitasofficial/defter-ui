import { type ColumnLayout, ConfirmDialog, Toast, type TableView, useDisplayMode } from '@defter/ui'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { model } from '../domain/model'
import { fresh, readDatabase, storageKey, backupText } from '../domain/storage'
import { useBlocker, useLocation, useNavigate } from '@tanstack/react-router'
import { NavigationContext } from '@defter/ui/shell'
import { demoUrl, parseRoute, pathFor, single, title } from '../domain/navigation'
import { today, uid } from '../domain/values'
import { moveKind } from '../domain/moves'
import { download } from '@defter/ui/utils'
import type { Company, Row } from '../domain/types'
import { componentsUrl } from '../urls'
import { demoHref, demoPath } from '../site'

interface Confirmation {
  title: string
  body: ReactNode
  accept: string
  run: () => void
  cancel?: () => void
}
declare module '@tanstack/react-router' {
  interface HistoryState {
    formKey?: string
    returnTo?: string
  }
}

function useDemoState() {
  const [initial] = useState(readDatabase)
  const { mode, setMode } = useDisplayMode(initial.database.mode)
  const [database, setDatabase] = useState(initial.database)
  const [temporary, setTemporary] = useState(initial.temporary)
  const [previous, setPrevious] = useState<Company | null>(null)
  const [message, setMessage] = useState({ text: '', id: 0 })
  const [confirm, ask] = useState<Confirmation | null>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const route = parseRoute(location.pathname + location.searchStr)
  const [pending, setPending] = useState<{ token: string; record: Partial<Row> }>()
  const draft = pending && location.state.formKey === pending.token ? pending.record : undefined
  const revision = location.pathname + (location.state.formKey ?? '')
  const origin = location.state.returnTo
  const returnTo = typeof origin === 'string' && /^\/(?![\\/])/.test(origin) ? origin : undefined
  const dirty = useRef(false)
  const submitted = useRef(false)
  function markDirty() {
    dirty.current = true
  }
  function markSaved() {
    dirty.current = false
  }
  function leaveForm(run: () => void, cancel?: () => void) {
    if (!dirty.current) return run()
    ask({
      title: 'Kaydedilmemiş değişiklikler var',
      body: 'Bu sayfadan çıkarsanız forma girdiğiniz değişiklikler kaybolacak.',
      accept: 'Kaydetmeden çık',
      run: () => {
        markSaved()
        run()
      },
      cancel,
    })
  }
  useBlocker({
    enableBeforeUnload: () => dirty.current,
    shouldBlockFn: ({ current, next, action }) => {
      // Module tabs share one draft. Switching tabs does not leave the editor.
      if (
        !dirty.current ||
        (current.pathname === '/modules' && next.pathname === '/modules' && action === 'REPLACE')
      )
        return false
      return new Promise<boolean>((resolve) =>
        leaveForm(
          () => resolve(false),
          () => resolve(true),
        ),
      )
    },
  })
  const listTabs = useRef(new Map<string, string>())
  const tableViews = useRef(new Map<string, TableView>())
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
    ask(null)
    submitted.current = false
  }, [revision])

  useEffect(() => {
    document.title = title(route.key) + ' · ' + company.name + ' · Demo'
    document.body.dataset.print = company.name + '   ·   DEMO   /   ' + data.fmt(today())
    return () => {
      delete document.body.dataset.print
    }
  }, [company.name, data, route.key])
  function formOrigin(href: string) {
    const target = parseRoute(demoPath(href))
    if (!['new', 'edit', 'virman', 'out'].includes(target.action)) return
    if (target.key === route.key && target.action === route.action) return returnTo
    if (route.action === 'view' || (!route.action && target.key === route.key)) return location.href
  }
  function openLink(href: string) {
    void navigate({
      href: demoHref(href),
      state: { returnTo: formOrigin(href) },
    })
  }
  function go(path: string, draft?: Partial<Row>, replace = false) {
    const href = componentsUrl(path) ?? demoUrl(path)
    // Keep financial drafts in memory, even for “create and repeat” on the same route.
    const formKey = replace && !draft ? location.state.formKey : uid()
    if (draft && formKey) setPending({ token: formKey, record: draft })
    else if (!dirty.current) setPending(undefined)
    ask(null)
    void navigate({
      href: demoHref(href),
      replace: replace || location.href === href,
      state: { formKey, returnTo: formOrigin(href) },
    })
  }

  function toast(text: string) {
    setMessage((m) => ({ text, id: m.id + 1 }))
  }
  function switchCompany(id: string, added?: Company) {
    leaveForm(() => {
      setDatabase((db) => ({
        ...db,
        active: id,
        companies: added ? [...db.companies, added] : db.companies,
      }))
      setPrevious(null)
      go('summary-view')
    })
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
    leaveForm(() => {
      replaceCompany(previous)
      setPrevious(null)
      go('summary-view')
      toast('Son değişiklik geri alındı.')
    })
  }
  function reset() {
    ask({
      title: 'Demo verileri sıfırlansın mı?',
      body:
        company.name +
        ' için yaptığınız değişikliklerin yerini başlangıçtaki örnek kayıtlar alacak. Diğer şirketler etkilenmez.',
      accept: 'Sıfırla',
      run: () => {
        markSaved()
        setPrevious(company)
        tableViews.current.clear()
        listTabs.current.clear()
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
    if (submitted.current) return
    const saved = put(table, record)
    if (!saved) return
    submitted.current = true
    markSaved()
    const backToDetail = route.action === 'edit' && returnTo && parseRoute(returnTo).id === saved.id
    go(more ? table + '/new' : backToDetail ? returnTo : pathFor(table, saved.id))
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
    returnTo: returnTo && demoHref(returnTo),
    markDirty,
    markSaved,
    openLink,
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
    listTabs,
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
      <NavigationContext value={state.openLink}>{children}</NavigationContext>
      {confirm && (
        <ConfirmDialog
          open
          danger
          title={confirm.title}
          onClose={() => {
            ask(null)
            confirm.cancel?.()
          }}
          cancelLabel={confirm.cancel ? 'Düzenlemeye dön' : 'İptal'}
          confirmLabel={confirm.accept}
          onConfirm={() => {
            ask(null)
            confirm.run()
          }}
        >
          {confirm.body}
        </ConfirmDialog>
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
  return {
    getToday: today,
    hiddenColumns: company.preferences[id]?.hidden ?? [],
    columnOrder: company.preferences[id]?.order ?? [],
    onColumnLayoutChange: (layout: ColumnLayout) =>
      change((c) => {
        c.preferences[id] = { ...layout, splitAmounts: true }
      }),
    initialView: tableViews.current.get(key),
    onViewChange: (view: TableView) => {
      tableViews.current.set(key, view)
    },
  }
}

export function useListTab(id: string) {
  const { company, listTabs } = useDemo()
  const key = company.id + '/' + id
  const [tab, setTab] = useState(() => listTabs.current.get(key) ?? 'all')
  return [
    tab,
    (value: string) => {
      listTabs.current.set(key, value)
      setTab(value)
    },
  ] as const
}
