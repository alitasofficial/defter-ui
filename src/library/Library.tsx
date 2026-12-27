import { useEffect, useState } from 'react'
import Frame from '../layout/Frame'
import { useSearchShortcut } from '../layout/useSearchShortcut'
import { componentsRoot } from '../routes'
import { entryUrl, useLibraryNavigation } from './navigation'
import {
  Badge,
  Button,
  CopyButton,
  EmptyState,
  Icon,
  iconNames,
  PageHeader,
  SearchInput,
  Table,
  Toast,
} from '../components'
import { norm } from '../domain/values'
import { entries, groups, type LibraryEntry } from './registry'
import './library.css'

function Code({ text }: { text: string }) {
  // Highlight tokens as text nodes. No source is executed by this viewer.
  const tokens = text.split(
    /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\b(?:import|export|default|function|from|return|const|type|let|true|false)\b|\b[A-Z][\w]*\b|[a-z][\w]*(?==))/g,
  )
  return (
    <div className="source">
      <div className="between">
        <span>TSX · src/Example.tsx</span>
        <CopyButton text={text} label="Kodu kopyala" />
      </div>
      <pre tabIndex={0}>
        <code>
          {tokens.map((part, i) =>
            i % 2 ? (
              <span
                key={i}
                className={
                  /^['"]/.test(part)
                    ? 'literal'
                    : /^[A-Z]/.test(part)
                      ? 'symbol'
                      : /^(?:const|let|import|export|type|function|default|from|return|false|true)$/.test(
                            part,
                          )
                        ? 'keyword'
                        : 'attr'
                }
              >
                {part}
              </span>
            ) : (
              part
            ),
          )}
        </code>
      </pre>
    </div>
  )
}
function Glyphs() {
  const [q, setQ] = useState('')
  const [message, setMessage] = useState('')
  return (
    <div className="glyphs">
      <SearchInput
        label="Simge ara"
        placeholder="Simge ara…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="glyph-grid">
        {iconNames
          .filter((n) => n.includes(norm(q)))
          .map((n) => (
            <button
              key={n}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(n)
                  setMessage(n + ' kopyalandı.')
                } catch {
                  setMessage(n)
                }
              }}
            >
              <Icon name={n} size={19} />
              <span>{n}</span>
            </button>
          ))}
      </div>
      {message && <Toast onClose={() => setMessage('')}>{message}</Toast>}
    </div>
  )
}

const sections = [
  ['', 'Önizleme', 'eye'],
  ['kod', 'Kod', 'code-2'],
  ['ozellikler', 'Özellikler', 'list'],
]
const orderedEntries = groups.flatMap((group) => entries.filter((entry) => entry.group === group))

function Details({ entry, tab, example }: { entry: LibraryEntry; tab: string; example: string | null }) {
  const [reset, setReset] = useState(0)
  const [narrow, setNarrow] = useState(false)
  const { name, summary, props, samples, icon, group } = entry
  const sample = samples.find((s) => s.key === example) || samples[0]
  const { Example, code } = sample
  const url = (section: string, variant = sample.key) => entryUrl(name, section, variant)
  const active = sections.some((t) => t[0] === tab) ? tab : ''
  const position = orderedEntries.indexOf(entry)
  const prev = orderedEntries[position - 1],
    next = orderedEntries[position + 1]
  return (
    <section className="entry-detail">
      <a className="all-link" href={componentsRoot}>
        <Icon name="arrow-left" size={14} /> Tüm komponentler
      </a>
      <div className="entry-name">
        <Icon name={icon} size={20} />
        <h1>{name}</h1>
        <Badge tone="neutral">{group}</Badge>
      </div>
      <p>{summary}</p>
      {samples.length > 1 && (
        <nav className="sample-options no-print" aria-label="Örnekler">
          {samples.map((s) => (
            <a
              key={s.key}
              href={url(active, s.key)}
              aria-current={sample.key === s.key ? 'page' : undefined}
            >
              {s.label}
            </a>
          ))}
        </nav>
      )}
      <div className="example-box">
        <div className="example-bar">
          <nav aria-label="Örnek sekmeleri">
            {sections.map(([key, label, symbol]) => (
              <a key={key} aria-current={active === key ? 'page' : undefined} href={url(key)}>
                <Icon name={symbol} size={14} />
                {label}
              </a>
            ))}
          </nav>
          {active === '' && (
            <div className="actions">
              <Button
                variant="ghost"
                className="preview-toggle"
                size="small"
                icon={narrow ? 'monitor' : 'panel-left-close'}
                aria-pressed={narrow}
                onClick={() => setNarrow(!narrow)}
              >
                {narrow ? 'Geniş' : 'Dar'}
              </Button>
              <Button
                variant="ghost"
                icon="rotate-ccw"
                size="small"
                aria-label="Örneği sıfırla"
                title="Örneği sıfırla"
                onClick={() => setReset(reset + 1)}
              />
            </div>
          )}
        </div>
        {active === 'kod' ? (
          <Code text={code} />
        ) : active === 'ozellikler' ? (
          <Table
            label={name + ' özellikleri'}
            headers={['Özellik', 'Tür', 'Kullanım']}
            rows={props.map(([prop, type, usage]) => [<code>{prop}</code>, <code>{type}</code>, usage])}
          />
        ) : (
          <div className="example-canvas">
            <div className={`example-body ${narrow ? 'narrow' : ''}`} data-demo={name}>
              <Example key={reset} />
            </div>
          </div>
        )}
      </div>
      {active === '' && (
        <>
          <div className="import-line">
            <code>import {'{ ' + name + ' }'} from './components'</code>
            <CopyButton text={`import { ${name} } from './components'`} />
          </div>
          {name === 'Icon' && <Glyphs />}
        </>
      )}
      <div className="between siblings">
        <span>
          {prev && (
            <a href={entryUrl(prev.name)}>
              <Icon name="chevron-left" />
              {prev.name}
            </a>
          )}
        </span>
        {next && (
          <a href={entryUrl(next.name)}>
            {next.name}
            <Icon name="chevron-right" />
          </a>
        )}
      </div>
    </section>
  )
}
function Tile({ entry }: { entry: LibraryEntry }) {
  const { name, Example, summary } = entry
  const url = entryUrl(name)
  return (
    <article className={'demo-tile' + (name === 'DataTable' ? ' double' : '')}>
      <div className="tile-head">
        <h2>
          <a href={url}>
            {name}
            <Icon name="chevron-right" size={14} />
          </a>
        </h2>
        <a href={url + '/kod'} className="code-link" aria-label={'Kod · ' + name}>
          <Icon name="code-2" size={14} />
          Kod
        </a>
      </div>
      <p>{summary}</p>
      <div className="example-canvas">
        <div className="example-body" data-demo={name}>
          <Example />
        </div>
      </div>
    </article>
  )
}

function LibraryIndex({ visible, current }: { visible: LibraryEntry[]; current?: LibraryEntry }) {
  return (
    <nav className="library-index" aria-label="Komponent dizini">
      <a href={componentsRoot} aria-current={!current ? 'page' : undefined}>
        <Icon name="layout-grid" size={15} />
        Tüm komponentler
        <small>{entries.length}</small>
      </a>
      {groups.map((group) => {
        const items = visible.filter((e) => e.group === group)
        if (!items.length) return null
        return (
          <div key={group}>
            <h2>{group}</h2>
            {items.map((item) => (
              <a
                key={item.name}
                href={entryUrl(item.name)}
                aria-current={current === item ? 'page' : undefined}
              >
                <Icon name={item.icon} size={15} />
                {item.name}
              </a>
            ))}
          </div>
        )
      })}
    </nav>
  )
}

function LibraryHeader({
  query,
  onChange,
  onSubmit,
}: {
  query: string
  onChange: (value: string) => void
  onSubmit: () => boolean
}) {
  const search = useSearchShortcut()
  return (
    <>
      <a className="docs-brand" href={componentsRoot} aria-label="Defter UI Tasarım sistemi">
        <img src="/defter.svg" width="29" height="29" alt="" />
        <span>
          Defter UI <small>Tasarım sistemi</small>
        </span>
      </a>
      <div className="docs-search">
        <SearchInput
          ref={search}
          label="Komponent ara"
          placeholder="Komponent ara…"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onChange('')
            } else if (e.key === 'Enter' && query.trim()) {
              e.preventDefault()
              if (onSubmit()) e.currentTarget.blur()
            }
          }}
        />
        {!query && <kbd>{/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>}
      </div>
      <a className="demo-link" href="/" aria-label="UI demosu" title="UI demosu">
        <Icon name="monitor" size={15} />
        <span>UI demosu</span>
      </a>
    </>
  )
}

export default function Library() {
  const { name, tab, example, query, setQuery, navigate, followLink } = useLibraryNavigation()
  const term = norm(query)
  const current = !term ? entries.find((entry) => norm(entry.name) === norm(name)) : undefined
  const visible = term
    ? entries.filter((entry) =>
        norm(
          [entry.name, entry.group, entry.summary, ...entry.props.map((prop) => prop[0])].join(' '),
        ).includes(term),
      )
    : entries
  useEffect(() => {
    document.title = (current?.name || 'Komponentler') + ' · Defter UI'
  }, [current])

  function openMatch() {
    const match = visible.find((entry) => norm(entry.name) === term) ?? visible[0]
    if (!match) return false
    navigate(entryUrl(match.name))
    return true
  }

  return (
    <div className="docs" onClick={followLink}>
      <Frame
        navigationKey={name}
        header={
          <LibraryHeader
            query={query}
            onChange={(value) => {
              setQuery(value)
              window.scrollTo(0, 0)
            }}
            onSubmit={openMatch}
          />
        }
        sidebar={<LibraryIndex current={current} visible={visible} />}
      >
        <div className="library">
          {current ? (
            <Details key={current.name} entry={current} tab={tab} example={example} />
          ) : (
            <>
              <PageHeader
                title={
                  <>
                    {term ? 'Arama sonuçları' : 'Komponentler'}{' '}
                    <span aria-live="polite" className={term ? undefined : 'catalog-count'}>
                      {visible.length}
                    </span>
                  </>
                }
              />
              {visible.length ? (
                <div className="library-grid">
                  {visible.map((entry) => (
                    <Tile key={entry.name} entry={entry} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon="search"
                  title="Eşleşen komponent yok"
                  action={<Button onClick={() => setQuery('')}>Aramayı temizle</Button>}
                />
              )}
            </>
          )}
        </div>
      </Frame>
    </div>
  )
}
