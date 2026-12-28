import { useState } from 'react'
import { useDemo } from '../app/Demo'
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  Icon,
  Input,
  LinkButton,
  PageHeader,
  SearchInput,
  Select,
  Table,
  Textarea,
} from '../components'
import { catalog, title, directConfig, isDemoPath } from '../domain/navigation'
import { modes } from '../layout/useDisplayMode'
import { norm, settingsOf } from '../domain/values'
import { previewRoutes } from '../domain/modules.json'
import settingsIcons from '../domain/settingsIcons.json'
import type { Mode, Fields, Row } from '../domain/types'
import Definition from './Definition'
import Preview from './Preview'

function Configuration({ id }: { id: string }) {
  const { company, database, change, go, toast } = useDemo()
  const info = settingsOf(company, id)
  const back =
    id === 'base-currency-form'
      ? 'currencies'
      : id === 'default-inventory-location-form'
        ? 'inventory-locations'
        : 'settings'
  const fields = {
    'business-details-form': (
      <>
        <Input label="Şirket adı" name="name" defaultValue={company.name} required />
        <Input label="Ülke" name="country" defaultValue={info.country || 'Türkiye'} />
        <Input label="E-posta" type="email" name="email" defaultValue={info.email} />
        <Textarea label="Adres" name="address" defaultValue={info.address} />
      </>
    ),
    'lock-date-form': (
      <Input
        label="Bu tarih ve öncesini kilitle"
        name="lock"
        type="date"
        defaultValue={company.settings.lock}
      />
    ),
    'date-and-number-format-form': (
      <>
        <Select
          label="Tarih formatı"
          name="style"
          defaultValue={info.style}
          options={['GG.AA.YYYY', 'GG/AA/YYYY', 'YYYY-AA-GG']}
        />
        <Select
          label="Sayı formatı"
          name="numbers"
          defaultValue={info.numbers}
          options={['1.234,56', '1,234.56']}
        />
      </>
    ),
    'base-currency-form': (
      <>
        <Select label="Para birimi" name="code" required options={['TRY']} />
        <Input label="Ad" name="name" defaultValue={info.name || 'Türk lirası'} />
        <Select label="Sembol" name="symbol" defaultValue={info.symbol} options={['₺', 'TL']} />
      </>
    ),
    'email-settings': (
      <>
        <Input label="Yerel taslaklar için adres" name="reply" type="email" defaultValue={info.reply} />
        <Textarea label="İmza" name="signature" defaultValue={info.signature} />
      </>
    ),
    'default-inventory-location-form': (
      <>
        <Input label="Depo adı" name="name" defaultValue={info.name || 'Merkez Depo'} />
        <Input label="Kod" name="code" defaultValue={info.code} />
      </>
    ),
    'billable-expenses-form': <Checkbox label="Etkin" name="active" defaultChecked={!!info.active} />,
    'withholding-tax-form': (
      <>
        <Input label="Stopaj vergisi alacağı" name="sales" defaultValue={info.sales} />
        <Input label="Ödenecek stopaj vergisi" name="purchases" defaultValue={info.purchases} />
      </>
    ),
  }
  return (
    <>
      <PageHeader title={title(id)} />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const values = Object.fromEntries(new FormData(e.currentTarget)) as Fields
          if (
            id === 'business-details-form' &&
            (!values.name.trim() ||
              database.companies.some((c) => c !== company && norm(c.name) === norm(values.name)))
          )
            return toast('Geçerli ve benzersiz bir ad girin.')
          change(
            (c) => {
              if (id === 'business-details-form') c.name = values.name.trim()
              if (id === 'lock-date-form') c.settings.lock = values.lock
              c.settings[id] = values
            },
            title(id) + ' güncellendi',
            id,
          )
          go(back)
          toast('Ayar kaydedildi.')
        }}
      >
        <Card
          footer={
            <>
              <Button type="submit" variant="primary">
                Kaydet
              </Button>
              <LinkButton href={'#' + back}>Vazgeç</LinkButton>
            </>
          }
        >
          <div className="field-grid">{fields[id as keyof typeof fields]}</div>
        </Card>
      </form>
    </>
  )
}
function Home() {
  const [q, setQ] = useState('')
  const links = Object.entries(catalog.settings.links!).filter(([k, n]) =>
    norm(n + ' ' + title(k)).includes(norm(q)),
  )
  return (
    <>
      <PageHeader
        title="Ayarlar"
        actions={
          <SearchInput
            label="Ayarlarda ara"
            placeholder="Ayarlarda ara…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        }
      />
      {links.length ? (
        <div className="settings">
          {links.map(([k, name]) => (
            <a key={k} href={'#' + k}>
              <Icon name={(settingsIcons as Fields)[k] || 'settings'} />
              {k === 'customer-portals' ? title(k) : name}
            </a>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Eşleşen ayar yok"
          action={<Button onClick={() => setQ('')}>Temizle</Button>}
        />
      )}
    </>
  )
}
function List({ id: t }: { id: string }) {
  const { books, mode, rows, fmt, num, money, setMode, remove } = useDemo()
  const links = Object.entries(catalog[t]?.links || {}).filter(
    ([k]) =>
      isDemoPath(k) &&
      !['settings', t, 'reorder-chart-of-accounts', 'upgrade-classic-custom-field'].includes(k) &&
      !(
        catalog[k]?.links?.[t] &&
        Object.keys(catalog[k].links || {}).length > 6 &&
        !k.endsWith('-form')
      ),
  )
  const forms = links.filter(([k]) => k.endsWith('-form') && !directConfig.includes(k))
  const children = links.filter(([k]) => !forms.some(([f]) => f === k))
  const list = rows(t)
  const create = forms.map(([k, n]) => (
    <LinkButton icon="plus" variant="primary" key={k} href={'#' + k}>
      {n.startsWith('Yeni') ? n : 'Yeni ' + title(k)}
    </LinkButton>
  ))
  const value = (x: Row) =>
    t === 'exchange-rates'
      ? fmt(x.date) + ' · ' + num(x.rate, 4) + ' ₺'
      : x.rate != null
        ? '%' + x.rate
        : x.amount != null
          ? money(x.amount)
          : x.price != null
            ? money(x.price)
            : x.code || x.date || String(x.text || '')
  return (
    <>
      <PageHeader title={title(t)} actions={create} />
      {!!children.length && (
        <div className="settings mb">
          {children.map(([k, n]) => (
            <a key={k} href={'#' + k}>
              <Icon name="folder" />
              {n || title(k)}
            </a>
          ))}
        </div>
      )}
      {t === 'chart-of-accounts' && (
        <Card title="Yevmiye hesapları" padded={false}>
          <Table
            label="Yevmiye hesapları"
            headers={['Hesap']}
            rows={books
              .accounts()
              .map((a) => [<a href={'#transactions?account=' + encodeURIComponent(a)}>{a}</a>])}
          />
        </Card>
      )}
      {t === 'themes' && (
        <Card title="Görünüm">
          <div className="actions">
            {Object.entries(modes).map(([k, n]) => (
              <Button
                key={k}
                icon="monitor"
                variant={k === mode ? 'primary' : 'default'}
                onClick={() => setMode(k as Mode)}
              >
                {n}
              </Button>
            ))}
          </div>
        </Card>
      )}
      {(forms.length > 0 || !children.length) && (
        <Card title={'Tanımlar · ' + list.length} padded={false}>
          <Table
            label="Tanımlar"
            headers={['Ad / Açıklama', 'Değer', '']}
            numeric={[2]}
            rows={list.map((x) => {
              const form = String(x.form || forms[0]?.[0] || '')
              return [
                x.name || x.description || x.code || '—',
                value(x),
                <>
                  {form && isDemoPath(form) && (
                    <LinkButton size="small" href={'#' + form + '/edit/' + x.id}>
                      Düzenle
                    </LinkButton>
                  )}{' '}
                  <Button icon="trash-2" variant="danger" size="small" onClick={() => remove(t, [x])}>
                    Sil
                  </Button>
                </>,
              ]
            })}
            empty={<EmptyState title="Tanım yok." />}
          />
        </Card>
      )}
    </>
  )
}
export default function Settings() {
  const {
    route: { key },
  } = useDemo()
  if (key === 'settings') return <Home />
  if (directConfig.includes(key)) return <Configuration id={key} />
  if (Object.hasOwn(previewRoutes, key)) return <Preview kind={(previewRoutes as Fields)[key]} />
  if (key.endsWith('-form')) return <Definition />
  return <List id={key} />
}
