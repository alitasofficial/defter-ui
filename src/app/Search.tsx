import { useEffect, useId, useRef, useState } from 'react'
import { useDemo } from './Demo'
import { catalog, navItems, tableKeys, aliases, title, single, pathFor } from '../domain/navigation'
import { norm } from '../domain/values'
import { Icon } from '../components'
// Read the file list at build time without importing the example code into the app shell.
const componentNames = Object.keys(import.meta.glob('../library/examples/*.tsx')).map((path) =>
  path.split('/').at(-1)!.slice(0, -4),
)

type Result = { path: string; label: string; icon: string; hint: string }
function search(query: string, { rows, label }: ReturnType<typeof useDemo>) {
  const seen = new Set<string>(),
    result: Result[] = []
  const q = norm(query)
  function add(path: string, label: string, icon: string, hint = '') {
    if (!path || seen.has(path) || result.length >= 25) return
    seen.add(path)
    result.push({ path, label, icon, hint })
  }
  for (const s of rows('shortcuts'))
    if (s.path && s.name && norm(s.name).includes(q)) add(s.path, s.name, 'bookmark', 'Kısayol')
  if (!q) {
    for (const k of [
      'sales-invoices',
      'purchase-invoices',
      'receipts',
      'payments',
      'cariler',
      'inventory-items',
    ])
      add(k + '/new', 'Yeni ' + single(k), 'plus')
    add('tabs-form', 'Modüller', 'sliders-horizontal')
    add('komponentler', 'Komponentler', 'blocks')
  } else {
    if (norm('komponentler koponentler components bileşenler').includes(q))
      add('komponentler', 'Komponentler', 'blocks', 'Arayüz')
    for (const n of componentNames)
      if (norm(n) === q) add('komponentler/' + n, n, 'component', 'Komponent')
    for (const [k, t, icon] of navItems) if (norm(t).includes(q)) add(k, t, icon, 'Sayfa')
    if (q.length >= 3)
      for (const n of componentNames)
        if (norm(n).includes(q)) add('komponentler/' + n, n, 'component', 'Komponent')
    for (const k of tableKeys) {
      if (result.length >= 25) break
      for (const x of rows(k)) {
        const party = label('cariler', x.party)
        if (
          norm(
            [
              x.name,
              x.ref,
              x.code,
              x.description,
              x.issuer,
              x.bankName,
              x.email,
              x.phone,
              x.group,
              x.alias,
              x.taxNumber,
              party,
              label('cariler', x.toParty),
            ].join(' '),
          ).includes(q)
        )
          add(
            pathFor(k, x.id),
            [x.code, x.ref, x.name || party || x.description].filter(Boolean).join(' · '),
            navItems[catalog[k].tab][2],
            single(k),
          )
      }
    }
    for (const k of Object.keys(catalog))
      if (norm(title(k)).includes(q) && !Object.hasOwn(aliases, k))
        add(k, title(k), 'file-text', k.endsWith('-form') ? 'Form' : 'Sayfa')
  }
  return result
}

export default function Search() {
  const demo = useDemo()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  const matches = open ? search(q, demo) : []
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        input.current?.focus()
        input.current?.select()
      }
    }
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])
  function close() {
    setOpen(false)
    input.current?.blur()
  }
  return (
    <div className="global" ref={box}>
      <Icon name="search" size={13} />
      <input
        type="search"
        autoComplete="off"
        ref={input}
        placeholder="Ara…"
        aria-label="Genel arama"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open && matches[index] ? id + index : undefined}
        value={q}
        onFocus={() => {
          setOpen(true)
          setIndex(0)
        }}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value)
          setIndex(0)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            close()
          }
          if (!matches.length) return
          if (e.key === 'Enter') {
            e.preventDefault()
            demo.go(matches[index].path)
            close()
          }
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault()
            const next = (index + matches.length + (e.key === 'ArrowDown' ? 1 : -1)) % matches.length
            setIndex(next)
            document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' })
          }
        }}
      />
      <kbd>{/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
      <div
        className="popover global-results"
        id={id}
        role="listbox"
        aria-label="Arama sonuçları"
        hidden={!open}
      >
        <div className="poplabel">{q ? 'Arama sonuçları' : 'Hızlı erişim'}</div>
        {matches.map((r, i) => (
          <a
            key={r.path}
            id={id + i}
            role="option"
            aria-selected={index === i}
            className={index === i ? 'focused' : ''}
            href={'#' + r.path}
            tabIndex={-1}
            onClick={close}
          >
            <Icon name={r.icon} />
            {r.label}
            {r.hint && <small>{r.hint}</small>}
          </a>
        ))}
        {!matches.length && <p className="empty">Sonuç bulunamadı</p>}
      </div>
    </div>
  )
}
