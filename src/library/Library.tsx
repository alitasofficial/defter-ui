import { useEffect, useState } from 'react'
import Frame from '../layout/Frame'
import { Brand, DisplayModeMenu, HeaderSearch, RailLink } from '../layout/Navigation'
import { useDisplayMode } from '../layout/useDisplayMode'
import { useSearchShortcut } from '../layout/useSearchShortcut'
import { componentsRoot } from '../routes'
import { entryUrl, useLibraryNavigation } from './navigation'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  EmptyState,
  Icon,
  iconNames,
  LinkButton,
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
    <Card
      className="source"
      title="TSX · src/Example.tsx"
      extra={<CopyButton text={text} label="Kodu kopyala" />}
      padded={false}
    >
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
    </Card>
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
            <Button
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
            </Button>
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
  const { name, summary, props, samples, group } = entry
  const sample = samples.find((s) => s.key === example) || samples[0]
  const { Example, code } = sample
  const importLine = `import { ${name} } from './components'`
  const url = (section: string, variant = sample.key) => entryUrl(name, section, variant)
  const active = sections.some((t) => t[0] === tab) ? tab : ''
  const position = orderedEntries.indexOf(entry)
  const prev = orderedEntries[position - 1],
    next = orderedEntries[position + 1]
  return (
    <section className="entry-detail">
      <div className="entry-name">
        <PageHeader
          title={name}
          actions={
            samples.length > 1 && (
              <nav className="sample-options actions" aria-label="Örnekler">
                {samples.map((s) => (
                  <LinkButton
                    key={s.key}
                    href={url(active, s.key)}
                    variant={sample === s ? 'primary' : 'default'}
                    aria-current={sample === s ? 'page' : undefined}
                  >
                    {s.label}
                  </LinkButton>
                ))}
              </nav>
            )
          }
        />
      </div>
      <div className="quickbar">
        <Badge tone="neutral">{group}</Badge>
        <span className="muted">{summary}</span>
      </div>
      <div className="example-box">
        <div className="example-bar bordered-tabs between">
          <nav className="module-tabs" aria-label="Örnek sekmeleri">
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
                className="preview-toggle"
                size="small"
                icon={narrow ? 'monitor' : 'panel-left-close'}
                aria-pressed={narrow}
                onClick={() => setNarrow(!narrow)}
              >
                {narrow ? 'Geniş' : 'Dar'}
              </Button>
              <Button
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
          <Card padded={false}>
            <Table
              label={name + ' özellikleri'}
              headers={['Özellik', 'Tür', 'Kullanım']}
              rows={props.map(([prop, type, usage]) => [
                <code>{prop}</code>,
                <code>{type}</code>,
                usage,
              ])}
            />
          </Card>
        ) : (
          <div className={narrow ? 'example-body narrow' : 'example-body'} data-demo={name}>
            <Example key={reset} />
          </div>
        )}
      </div>
      {active === '' && (
        <>
          <Card
            className="import-line mt"
            title={<code>{importLine}</code>}
            extra={<CopyButton text={importLine} />}
          />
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
    <Card
      className={'demo-tile' + (name === 'DataTable' ? ' full' : '')}
      title={
        <div className="tile-head">
          <h2>
            <a href={url}>
              {name}
              <Icon name="chevron-right" size={14} />
            </a>
          </h2>
        </div>
      }
      extra={
        <LinkButton href={url + '/kod'} size="small" icon="code-2" aria-label={'Kod · ' + name}>
          Kod
        </LinkButton>
      }
    >
      <p className="muted small-text mb">{summary}</p>
      <div className="example-body" data-demo={name}>
        <Example />
      </div>
    </Card>
  )
}

function LibraryIndex({ visible, current }: { visible: LibraryEntry[]; current?: LibraryEntry }) {
  return (
    <>
      <nav className="library-index" aria-label="Komponent dizini">
        <RailLink
          href={componentsRoot}
          active={!current}
          icon="layout-grid"
          label="Tüm komponentler"
          count={entries.length}
        />
        {groups.map((group) => {
          const items = visible.filter((e) => e.group === group)
          if (!items.length) return null
          return (
            <div key={group}>
              <h2>{group}</h2>
              {items.map((item) => (
                <RailLink
                  key={item.name}
                  href={entryUrl(item.name)}
                  active={current === item}
                  icon={item.icon}
                  label={item.name}
                />
              ))}
            </div>
          )
        })}
      </nav>
      <div className="rail-end">
        <span>Tasarım sistemi</span>
      </div>
    </>
  )
}

function LibraryHeader({
  current,
  query,
  onChange,
  onSubmit,
}: {
  current?: LibraryEntry
  query: string
  onChange: (value: string) => void
  onSubmit: () => boolean
}) {
  const search = useSearchShortcut()
  const display = useDisplayMode()
  return (
    <>
      <a className="brand" href={componentsRoot} aria-label="Defter UI Tasarım sistemi">
        <Brand name="Defter UI" />
      </a>
      <Breadcrumbs
        items={current ? [{ label: 'Komponentler', href: componentsRoot }, { label: current.name }] : []}
      />
      <HeaderSearch
        ref={search}
        aria-label="Komponent ara"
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
      <DisplayModeMenu {...display} />
      <a className="drop userbtn" href="/" aria-label="UI demosu" title="UI demosu">
        <Icon name="house" />
        <span className="top-label">UI demosu</span>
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
    <div onClick={followLink}>
      <Frame
        navigationKey={name}
        header={
          <LibraryHeader
            current={current}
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
                title={term ? 'Arama sonuçları' : 'Komponentler'}
                actions={
                  <span className={term ? 'muted' : 'muted catalog-count'} aria-live="polite">
                    {visible.length} komponent
                  </span>
                }
              />
              {visible.length ? (
                <div className="grid-two library-grid">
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
