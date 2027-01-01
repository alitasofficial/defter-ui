import {
  aliases,
  catalog,
  demoTables,
  demoUrl,
  isDemoPath,
  pathFor,
  single,
  standard,
  title,
} from '../domain/navigation'
import { HeaderSearch } from '@defter/ui/shell'
import { Icon, Link, useSearchShortcut } from '@defter/ui'
import { useEffect, useId, useRef, useState } from 'react'
import { useDemo } from './Demo'
import { demoHref } from '../site'
import { menuItems } from '../domain/menu'
import { norm } from '../domain/values'

type Result = { path: string; label: string; icon: string; hint: string }
function search(query: string, { rows, label }: ReturnType<typeof useDemo>) {
  const seen = new Set<string>(),
    result: Result[] = []
  const q = norm(query)
  function add(path: string, label: string, icon: string, hint = '') {
    if (!path || seen.has(path) || result.length >= 25 || !isDemoPath(path)) return
    seen.add(path)
    result.push({ path, label, icon, hint })
  }
  for (const s of rows('shortcuts'))
    if (s.path && s.name && norm(s.name).includes(q)) add(s.path, s.name, 'bookmark', 'Kısayol')
  if (!q) {
    for (const k of ['sales-invoices', 'receipts', 'cariler', 'inventory-items'])
      add(k + '/new', 'Yeni ' + single(k), 'plus')
    add('tabs-form', 'Modüller', 'sliders-horizontal')
  } else {
    for (const k of standard) {
      const { name, icon } = menuItems.get(k)!
      if (norm(name).includes(q)) add(k, name, icon, 'Sayfa')
    }
    for (const k of demoTables) {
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
            menuItems.get(k)!.icon,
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
  const input = useSearchShortcut()
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  const matches = open ? search(q, demo) : []
  useEffect(() => {
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])
  function close() {
    setOpen(false)
    input.current?.blur()
  }
  return (
    <HeaderSearch
      containerRef={box}
      ref={input}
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
    >
      <div
        className="popover global-results"
        id={id}
        role="listbox"
        aria-label="Arama sonuçları"
        hidden={!open}
      >
        <div className="poplabel">{q ? 'Arama sonuçları' : 'Hızlı erişim'}</div>
        {matches.map((r, i) => (
          <Link
            key={r.path}
            id={id + i}
            role="option"
            aria-selected={index === i}
            className={index === i ? 'focused' : ''}
            href={demoHref(demoUrl(r.path))}
            tabIndex={-1}
            onClick={close}
          >
            <Icon name={r.icon} />
            {r.label}
            {r.hint && <small>{r.hint}</small>}
          </Link>
        ))}
        {!matches.length && <p className="empty">Sonuç bulunamadı</p>}
      </div>
    </HeaderSearch>
  )
}
