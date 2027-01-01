import { StrictMode, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  Button,
  DefterProvider,
  Drawer,
  Icon,
  Link,
  Modal,
  SearchInput,
  Select,
  useDefter,
  type Mode,
  type IconName,
} from '@defter/ui'
import { norm } from '@defter/ui/utils'
import '@defter/ui/styles.css'
import './docs.css'
import { byName, library, groups, href, pageNames, repo, version } from './library'
import { Welcome, Install, Design, Browse, Recipes, Releases } from './guides'
import { ApiIndex, Reference } from './reference'
import mark from './mark.svg'

const pages: Record<string, [ComponentType, IconName]> = {
  baslangic: [Welcome, 'house'],
  kurulum: [Install, 'package'],
  tasarim: [Design, 'palette'],
  bilesenler: [Browse, 'component'],
  tarifler: [Recipes, 'book-open'],
  api: [ApiIndex, 'code-2'],
  surum: [Releases, 'history'],
}
const readPath = () => location.hash.slice(2).split('/')[0] || 'baslangic'
const searchEntries = [
  ...Object.entries(pageNames).map(([name, title]) => ({
    name,
    title,
    category: 'Rehber',
    summary: '',
  })),
  ...library.map(({ name, summary, category }) => ({ name, title: name, category, summary })),
]
function Navigation({ page, close }: { page: string; close?: () => void }) {
  const container = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const entry = container.current?.querySelector<HTMLElement>('[aria-current]')
    if (entry && container.current && container.current.scrollHeight > container.current.clientHeight) {
      const outer = container.current.getBoundingClientRect(),
        inner = entry.getBoundingClientRect()
      if (inner.top < outer.top || inner.bottom > outer.bottom)
        container.current.scrollTop += inner.top - outer.top - 48
    }
  }, [page])
  return (
    <nav className="ref-nav" ref={container} aria-label="Kılavuz">
      <div className="ref-nav-group">
        {Object.entries(pageNames).map(([name, label]) => (
          <Link
            key={name}
            href={href(name)}
            aria-current={page === name ? 'page' : undefined}
            onClick={close}
          >
            <Icon name={pages[name][1]} />
            {label}
            {name === 'bilesenler' && <span>{library.length}</span>}
          </Link>
        ))}
      </div>
      {groups.map((group) => (
        <div className="ref-nav-section" key={group}>
          <h2>{group}</h2>
          {library
            .filter((item) => item.category === group)
            .map((item) => (
              <Link
                key={item.name}
                href={href(item.name)}
                aria-current={page === item.name ? 'page' : undefined}
                onClick={close}
              >
                {item.name}
              </Link>
            ))}
        </div>
      ))}
    </nav>
  )
}
function Search({ close }: { close: () => void }) {
  const [q, search] = useState('')
  const [index, focus] = useState(0)
  const results = searchEntries.filter(({ name, title, category, summary }) =>
    norm(name + ' ' + title + ' ' + category + ' ' + summary).includes(norm(q)),
  )
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [index, q])
  return (
    <Modal open title="Rehberde ara" onClose={close}>
      <SearchInput
        data-focus
        label="Arama"
        value={q}
        placeholder="Bileşen, konu veya işlem yazın…"
        role="combobox"
        aria-autocomplete="list"
        aria-controls="ref-results"
        aria-expanded={!!results.length}
        aria-activedescendant={results.length ? 'hit-' + index : undefined}
        onChange={(e) => {
          search(e.currentTarget.value)
          focus(0)
        }}
        onKeyDown={(e) => {
          if (!results.length || e.nativeEvent.isComposing) return
          if (e.key === 'Enter') {
            e.preventDefault()
            location.hash = href(results[index].name)
            close()
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            focus((index + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
          }
        }}
      />
      {results.length ? (
        <div className="ref-results" id="ref-results" role="listbox" aria-label="Sonuçlar" ref={list}>
          {results.map(({ title, name, category }, i) => (
            <Link
              key={name}
              role="option"
              tabIndex={-1}
              id={'hit-' + i}
              aria-selected={i === index}
              href={href(name)}
              onClick={close}
            >
              <span>{title}</span>
              <span>{category}</span>
            </Link>
          ))}
        </div>
      ) : (
        <p id="ref-results" className="ref-no-results" role="status">
          Sonuç bulunamadı. Başka bir terim deneyin.
        </p>
      )}
    </Modal>
  )
}
function Shell() {
  const [page, setPage] = useState(readPath)
  const [menu, openMenu] = useState(false)
  const [search, openSearch] = useState(false)
  const { density, setDensity } = useDefter()
  const item = byName(page)
  const Guide = Object.hasOwn(pages, page) ? pages[page][0] : null
  const main = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    function change() {
      openMenu(false)
      openSearch(false)
      setPage(readPath())
      window.scrollTo(0, 0)
      requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
    }
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented) return
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault()
        openSearch(true)
      }
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  useEffect(() => {
    document.title = (item?.name ?? (Guide ? pageNames[page] : 'Sayfa bulunamadı')) + ' · Defter UI'
  }, [page, item, Guide])
  return (
    <>
      <Link
        className="ref-skip"
        href="#icerik"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        İçeriğe geç
      </Link>
      <header className="ref-top">
        <div className="ref-top-row">
          <Button
            className="ref-menu"
            variant="plain"
            icon="menu"
            aria-label="Menüyü aç"
            onClick={() => openMenu(true)}
          />
          <Link className="ref-brand" href={href('baslangic')}>
            <img width="32" height="32" alt="" src={mark} />
            Defter UI <span>v{version}</span>
          </Link>
          <Button
            className="ref-search"
            variant="plain"
            icon="search"
            aria-label="Bileşen veya konu ara…"
            aria-keyshortcuts="Control+k Meta+k"
            onClick={() => openSearch(true)}
          >
            <span>Bileşen veya konu ara…</span>
            <kbd aria-hidden="true" data-hint="Ctrl K" />
          </Button>
          <div className="ref-controls">
            <Select
              aria-label="Yoğunluk"
              options={[
                ['classic', 'Klasik'],
                ['wide', 'Ferah'],
              ]}
              value={density}
              onChange={(e) => setDensity(e.currentTarget.value as Mode)}
            />
            <Link href={repo} target="_blank" rel="noreferrer" className="ref-github">
              GitHub <Icon name="arrow-up-right" size="small" />
            </Link>
          </div>
        </div>
      </header>
      <div className="ref-layout">
        <aside>
          <Navigation page={page} />
        </aside>
        <main ref={main} id="icerik" tabIndex={-1}>
          {Guide ? (
            <Guide />
          ) : item ? (
            <Reference key={item.name} item={item} />
          ) : (
            <div className="ref-article">
              <h1>Sayfa bulunamadı</h1>
              <Link href={href('baslangic')}>Genel bakışa dön</Link>
            </div>
          )}
          <footer className="ref-footer">
            <span>Defter UI · v{version}</span>
            <Link href={repo + '/tree/main/packages/ui'}>
              Paket kaynakları <Icon name="external-link" size="small" />
            </Link>
          </footer>
        </main>
      </div>
      {search && <Search close={() => openSearch(false)} />}
      <Drawer title="Kılavuz" side="left" open={menu} onClose={() => openMenu(false)}>
        <Navigation page={page} close={() => openMenu(false)} />
      </Drawer>
    </>
  )
}
function App() {
  const [, key, density, locale] = location.hash.slice(2).split('/')
  const isolated = location.hash.startsWith('#/yalin/') && byName(key)
  if (isolated) {
    const Preview = isolated.Example
    return (
      <DefterProvider
        density={density === 'wide' ? 'wide' : 'classic'}
        locale={locale === 'en-US' ? 'en-US' : 'tr-TR'}
      >
        <Preview />
      </DefterProvider>
    )
  }
  return (
    <DefterProvider className="ref-shell">
      <Shell />
    </DefterProvider>
  )
}
const root = createRoot(document.getElementById('docs')!)
flushSync(() =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
