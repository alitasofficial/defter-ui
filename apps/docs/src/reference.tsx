import { useState } from 'react'
import {
  Badge,
  Button,
  CopyButton,
  DefterProvider,
  Icon,
  Link,
  Select,
  Stack,
  useDefter,
} from '@defter/ui'
import info from 'virtual:defter-api'
import { repo, version, href, library, type Entry } from './library'

export function Code({ text, title = 'TSX' }: { text: string; title?: string }) {
  return (
    <div className="ref-code">
      <div>
        <span>{title}</span>
        <CopyButton text={text} />
      </div>
      <pre tabIndex={0} aria-label={title + ' kodu'}>
        <code>
          {text
            .split(
              /(\/\/[^\n]*|'[^'\n]*'|"[^"\n]*"|\b(?:import|export|from|function|const|return|default|type|true|false|null|new)\b|<\/?[A-Z][A-Za-z]+\b)/g,
            )
            .map((part, i) =>
              i % 2 === 0 ? (
                part
              ) : (
                <span
                  key={i}
                  className={
                    part.startsWith('<')
                      ? 'tag'
                      : /^['"]/.test(part)
                        ? 'literal'
                        : part.startsWith('//')
                          ? 'comment'
                          : 'keyword'
                  }
                >
                  {part}
                </span>
              ),
            )}
        </code>
      </pre>
    </div>
  )
}
export function Source({ name }: { name: string }) {
  const entry = info.api[name]
  return (
    <Link
      className="ref-source"
      href={repo + '/blob/main/' + entry.source}
      target="_blank"
      rel="noreferrer"
    >
      Kaynak <Icon name="external-link" size="small" />
    </Link>
  )
}
function Properties({ item }: { item: Entry }) {
  const props = item.api.props
  return (
    <section id="ozellikler">
      <h2>Özellikler</h2>
      {props.length ? (
        <>
          <p>TypeScript tanımından alınan bileşen özellikleri ve sık kullanılan HTML özellikleri.</p>
          <div className="ref-grid" role="region" aria-label={item.name + ' özellikleri'} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Ad</th>
                  <th>Tür</th>
                  <th>Durum</th>
                </tr>
              </thead>
              <tbody>
                {props.map((p) => (
                  <tr key={p.name}>
                    <td>
                      <code>{p.name}</code>
                    </td>
                    <td>
                      <code>{p.type}</code>
                    </td>
                    <td>{p.required ? <Badge>Zorunlu</Badge> : 'İsteğe bağlı'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p>
          Bu bileşen ek bir özellik gerektirmez. Ayrıntılar için <Source name={item.name} /> bağlantısını
          izleyin.
        </p>
      )}
    </section>
  )
}
export function Reference({ item }: { item: Entry }) {
  const { Example, name, api, code, summary, category, note, keyboard } = item
  const { density } = useDefter()
  const [locale, change] = useState('tr-TR')
  const [reset, restart] = useState(0)
  const [show, toggle] = useState(true)
  const frame = ['Frame', 'Sidebar'].includes(name)
  const index = library.indexOf(item)
  return (
    <article className="ref-article">
      <header className="ref-intro">
        <div className="ref-meta">
          <Link href={href('bilesenler')}>Bileşenler</Link>
          <Icon name="chevron-right" size="small" />
          {category}
        </div>
        <h1>{name}</h1>
        <p>{summary}</p>
        <Stack variant="between">
          <code>
            import {'{ ' + name + ' }'} from '{api.entry}'
          </code>
          <Source name={name} />
        </Stack>
      </header>
      <section id="ornek">
        <h2>Çalışan örnek</h2>
        <div className="ref-example">
          <div className="ref-bar">
            <div>
              <span className="ref-live" /> Önizleme
            </div>
            <Stack variant="actions">
              <Select
                aria-label="Örnek dili"
                value={locale}
                onChange={(e) => change(e.currentTarget.value)}
                size="small"
                options={[
                  ['tr-TR', 'tr-TR'],
                  ['en-US', 'en-US'],
                ]}
              />
              <Button size="small" icon="rotate-ccw" onClick={() => restart((v) => v + 1)}>
                Sıfırla
              </Button>
            </Stack>
          </div>
          <DefterProvider
            className={'ref-stage' + (frame ? ' isolated' : '')}
            locale={locale}
            key={reset}
          >
            {frame ? (
              <iframe title={name + ' örneği'} src={'#/yalin/' + name + '/' + density + '/' + locale} />
            ) : (
              <Example />
            )}
          </DefterProvider>
          <div className="ref-toggle">
            <Button
              variant="plain"
              size="small"
              aria-expanded={show}
              aria-controls="ornek-kod"
              icon="code-2"
              onClick={() => toggle(!show)}
            >
              {show ? 'Kodu gizle' : 'Kodu göster'}
            </Button>
          </div>
          <div id="ornek-kod" hidden={!show}>
            <Code text={code} title={name + '.tsx'} />
          </div>
        </div>
      </section>
      <section id="kullanim">
        <h2>Kullanım notları</h2>
        <div className="ref-tips">
          <div>
            <Icon name="lightbulb" />
            <strong>Ne zaman?</strong>
            <p>{note}</p>
          </div>
          <div>
            <Icon name="mouse-pointer-click" />
            <strong>Klavye ve erişim</strong>
            <p>{keyboard}</p>
          </div>
        </div>
      </section>
      <Properties item={item} />
      <nav className="ref-related" aria-label="Önceki ve sonraki bileşen">
        {index > 0 ? (
          <Link href={href(library[index - 1].name)}>← {library[index - 1].name}</Link>
        ) : (
          <span />
        )}
        {index < library.length - 1 && (
          <Link href={href(library[index + 1].name)}>{library[index + 1].name} →</Link>
        )}
      </nav>
    </article>
  )
}
export function ApiIndex() {
  return (
    <article className="ref-article">
      <header className="ref-intro">
        <div className="ref-meta">v{version}</div>
        <h1>API dizini</h1>
        <p>
          Paketin genel girişleri, tipleri ve kancaları. Stil dosyasını uygulamanın girişinde bir kez
          yükleyin.
        </p>
      </header>
      {['@defter/ui', '@defter/ui/utils', '@defter/ui/shell'].map((path) => (
        <section key={path}>
          <h2>{path}</h2>
          <div className="ref-grid">
            <table>
              <thead>
                <tr>
                  <th>Ad</th>
                  <th>Tür</th>
                  <th>Tanım</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(info.api)
                  .filter(([, item]) => item.entry === path)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([name, item]) => (
                    <tr key={name}>
                      <td>
                        {item.kind === 'component' ? (
                          <Link href={href(name)}>{name}</Link>
                        ) : (
                          <code>{name}</code>
                        )}
                      </td>
                      <td>
                        {item.kind === 'component'
                          ? 'Bileşen'
                          : item.kind === 'type'
                            ? 'Tip'
                            : name.startsWith('use')
                              ? 'Kanca'
                              : 'Değer'}
                      </td>
                      <td>
                        <Source name={name} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </article>
  )
}
