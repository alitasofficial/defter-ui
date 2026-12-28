import { Brand, DisplayModeMenu, Frame, HeaderSearch } from '@defter/ui/shell'
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  EmptyState,
  Grid,
  Icon,
  Link,
  LinkButton,
  PageHeader,
  SearchInput,
  Stack,
  Table,
  Toast,
  iconNames,
  type SidebarProps,
  useDisplayMode,
  useSearchShortcut,
} from '@defter/ui'
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { componentsRoot } from '../urls'
import { entryUrl } from './navigation'
import { norm } from '@defter/ui/utils'
import { entries, groups, type LibraryEntry } from './registry'
import Foundations from './Foundations'

const foundations = 'Foundations'
const foundationTerms = norm(
  'Temeller Foundations tasarım değerleri boyut tipografi renk boşluk kenar gölge simge',
)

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
              <span className="glyph-content">
                <Icon name={n} size="large" />
                <span>{n}</span>
              </span>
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
  const importLine = `import { ${name} } from '@defter/ui'`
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
      <Stack variant="toolbar">
        <Badge tone="neutral">{group}</Badge>
        <span className="muted">{summary}</span>
      </Stack>
      <div className="example-box">
        <div className="example-bar bordered-tabs between">
          <nav className="module-tabs" aria-label="Örnek sekmeleri">
            {sections.map(([key, label, symbol]) => (
              <Link key={key} aria-current={active === key ? 'page' : undefined} href={url(key)}>
                <Icon name={symbol} size="small" />
                {label}
              </Link>
            ))}
          </nav>
          {active === '' && (
            <Stack variant="actions">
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
            </Stack>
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
            <Example key={reset} narrow={narrow} />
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
      <Stack variant="between" className="siblings">
        <span>
          {prev && (
            <Link href={entryUrl(prev.name)}>
              <Icon name="chevron-left" />
              {prev.name}
            </Link>
          )}
        </span>
        {next && (
          <Link href={entryUrl(next.name)}>
            {next.name}
            <Icon name="chevron-right" />
          </Link>
        )}
      </Stack>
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
            <Link href={url}>
              {name}
              <Icon name="chevron-right" size="small" />
            </Link>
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

function librarySidebar(visible: LibraryEntry[], current?: string): SidebarProps {
  return {
    label: 'Komponent dizini',
    activeHref: current ? entryUrl(current) : componentsRoot,
    items: [
      { href: componentsRoot, icon: 'layout-grid', label: 'Tüm komponentler', count: entries.length },
      { href: entryUrl(foundations), icon: 'ruler', label: 'Temeller' },
    ],
    groups: groups.map((title) => ({
      title,
      items: visible
        .filter((entry) => entry.group === title)
        .map(({ name, icon }) => ({ href: entryUrl(name), icon, label: name })),
    })),
    footer: { label: 'Tasarım sistemi' },
  }
}

function LibraryHeader({
  listTitle,
  current,
  query,
  onChange,
  onSubmit,
}: {
  listTitle: string
  current?: string
  query: string
  onChange: (value: string) => void
  onSubmit: () => boolean
}) {
  const search = useSearchShortcut()
  const display = useDisplayMode()
  return (
    <>
      <Link className="brand" href={componentsRoot} aria-label="Defter UI Tasarım sistemi">
        <Brand name="Defter UI" />
      </Link>
      <Breadcrumbs
        items={
          current
            ? [{ label: listTitle, href: componentsRoot }, { label: current }]
            : [{ label: listTitle }]
        }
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
      <Link className="drop userbtn" href="/" aria-label="UI demosu" title="UI demosu">
        <Icon name="house" />
        <span className="top-label">UI demosu</span>
      </Link>
    </>
  )
}

export default function Library({
  name = '',
  tab = '',
  example = null,
}: {
  name?: string
  tab?: '' | 'kod' | 'ozellikler'
  example?: string | null
}) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const term = norm(query)
  const listTitle = term ? 'Arama sonuçları' : 'Komponentler'
  const isFoundations = !term && norm(name) === norm(foundations)
  const matchesFoundations = !!term && foundationTerms.includes(term)
  const current = !term ? entries.find((entry) => norm(entry.name) === norm(name)) : undefined
  const visible = term
    ? entries.filter((entry) =>
        norm(
          [entry.name, entry.group, entry.summary, ...entry.props.map((prop) => prop[0])].join(' '),
        ).includes(term),
      )
    : entries

  function openMatch() {
    const exact = visible.find((entry) => norm(entry.name) === term)
    const match = exact?.name ?? (matchesFoundations ? foundations : visible[0]?.name)
    if (!match) return false
    setQuery('')
    void navigate({ to: '/components/$component', params: { component: match } })
    return true
  }

  return (
    <Frame
      navigationKey={name}
      header={
        <LibraryHeader
          listTitle={listTitle}
          current={isFoundations ? 'Temeller' : current?.name}
          query={query}
          onChange={(value) => {
            setQuery(value)
            window.scrollTo(0, 0)
          }}
          onSubmit={openMatch}
        />
      }
      sidebar={librarySidebar(visible, isFoundations ? foundations : current?.name)}
    >
      <div className="library">
        {isFoundations ? (
          <Foundations />
        ) : current ? (
          <Details key={current.name} entry={current} tab={tab} example={example} />
        ) : (
          <>
            <PageHeader
              title={listTitle}
              actions={
                <span className={term ? 'muted' : 'muted catalog-count'} aria-live="polite">
                  {visible.length} komponent
                </span>
              }
            />
            {matchesFoundations && (
              <div className="mb">
                <LinkButton href={entryUrl(foundations)} icon="ruler">
                  Temeller
                </LinkButton>
              </div>
            )}
            {visible.length ? (
              <Grid variant="columns" className="library-grid">
                {visible.map((entry) => (
                  <Tile key={entry.name} entry={entry} />
                ))}
              </Grid>
            ) : matchesFoundations ? null : (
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
  )
}
