import { useState } from 'react'
import { useDemo } from '../app/Demo'
import {
  Badge,
  Button,
  CopyButton,
  EmptyState,
  Icon,
  iconNames,
  PageHeader,
  SearchInput,
  Select,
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
function Details({ entry }: { entry: LibraryEntry }) {
  const {
    route: { id, query },
  } = useDemo()
  const [reset, setReset] = useState(0)
  const [narrow, setNarrow] = useState(false)
  const { name, summary, props, samples, icon, group } = entry
  const sample = samples.find((s) => s.key === query.get('ornek')) || samples[0]
  const { Example, code } = sample
  const url = (section: string, variant = sample.key) =>
    '#komponentler/' + name + (section ? '/' + section : '') + (variant ? '?ornek=' + variant : '')
  const active = sections.some((t) => t[0] === id) ? id : ''
  const position = entries.indexOf(entry)
  const prev = entries[position - 1],
    next = entries[position + 1]
  return (
    <section className="entry-detail">
      <a className="all-link" href="#komponentler">
        <Icon name="arrow-left" size={14} /> Tüm komponentler
      </a>
      <div className="entry-name">
        <Icon name={icon} size={20} />
        <h2>{name}</h2>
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
            <a href={'#komponentler/' + prev.name}>
              <Icon name="chevron-left" />
              {prev.name}
            </a>
          )}
        </span>
        {next && (
          <a href={'#komponentler/' + next.name}>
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
  const url = '#komponentler/' + name
  return (
    <article className={'demo-tile' + (name === 'DataTable' ? ' double' : '')}>
      <div className="tile-head">
        <h3>
          <a href={url}>
            {name}
            <Icon name="chevron-right" size={14} />
          </a>
        </h3>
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

export default function Library() {
  const {
    route: { action },
    go,
  } = useDemo()
  const [query, setQuery] = useState('')
  const active = entries.find((e) => norm(e.name) === norm(action))
  const visible = entries.filter((e) =>
    norm([e.name, e.group, e.summary, ...e.props.map((p) => p[0])].join(' ')).includes(norm(query)),
  )
  const showDetail = active && !query
  return (
    <div className="library">
      <PageHeader
        title={
          <>
            <a href="#komponentler" onClick={() => setQuery('')}>
              Komponentler
            </a>{' '}
            <span>{entries.length}</span>
          </>
        }
        actions={
          <SearchInput
            label="Komponent ara"
            placeholder="Komponent ara…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        }
      />
      <div className="library-layout">
        <div className="mobile-index">
          <Select
            aria-label="Komponent seç"
            options={[['', 'Tümü'], ...visible.map((e) => e.name)]}
            value={showDetail ? active.name : ''}
            onChange={(e) => {
              go('komponentler' + (e.target.value ? '/' + e.target.value : ''))
            }}
          />
        </div>
        <nav className="library-index" aria-label="Komponent dizini">
          <a
            href="#komponentler"
            onClick={() => setQuery('')}
            aria-current={!showDetail ? 'page' : undefined}
          >
            <Icon name="layout-grid" />
            Tümü<small>{visible.length}</small>
          </a>
          {groups.map((group) => {
            const sub = visible.filter((e) => e.group === group)
            return (
              sub.length > 0 && (
                <div key={group}>
                  <h2>{group}</h2>
                  {sub.map((e) => (
                    <a
                      key={e.name}
                      href={'#komponentler/' + e.name}
                      onClick={() => setQuery('')}
                      aria-current={showDetail && active.name === e.name ? 'page' : undefined}
                    >
                      <Icon name={e.icon} size={14} />
                      {e.name}
                    </a>
                  ))}
                </div>
              )
            )
          })}
        </nav>
        {showDetail ? (
          <Details entry={active} />
        ) : visible.length ? (
          <div className="library-grid">
            {visible.map((e) => (
              <Tile key={e.name} entry={e} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="search"
            title="Eşleşen komponent yok"
            action={<Button onClick={() => setQuery('')}>Aramayı temizle</Button>}
          />
        )}
      </div>
    </div>
  )
}
