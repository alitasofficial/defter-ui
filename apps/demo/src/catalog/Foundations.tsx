import { useCallback, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Form,
  Grid,
  Icon,
  Input,
  LinkButton,
  PageHeader,
  Select,
  Stack,
  type ControlSize,
} from '@defter/ui'
import { entryUrl } from './navigation'

const colors = [
  ['primary', 'Ana renk', 'Bağlantı ve seçim'],
  ['success', 'Başarılı', 'Ödendi'],
  ['warning', 'Uyarı', 'Vade yaklaşıyor'],
  ['danger', 'Hata', 'Vadesi geçti'],
  ['muted', 'İkincil', 'Yardımcı metin'],
] as const
const sizes: [ControlSize, string][] = [
  ['small', 'Küçük'],
  ['default', 'Normal'],
  ['large', 'Büyük'],
]
const typeRoles = [
  ['page', 'Satış faturaları', 'Sayfa'],
  ['value', '128.450,00 ₺', 'Özet değer'],
  ['section', 'Fatura kalemleri', 'Bölüm'],
  ['body', 'Birim fiyat', 'Gövde'],
  ['caption', 'Son işlem · 09:45', 'Yardımcı'],
] as const
const spaces = [1, 2, 3, 4, 6, 8]
const surfaces = [
  ['radius-sm', 'Küçük köşe'],
  ['radius-md', 'Büyük köşe'],
  ['border', 'Kenar'],
  ['shadow-card', 'Kart'],
  ['shadow-menu', 'Açılır menü'],
  ['shadow-dialog', 'Pencere'],
] as const

function Variable({ name, value = 'var(--' + name + ')' }: { name: string; value?: string }) {
  return (
    <span className="fd-variable" title={value + ' kopyala'}>
      <CopyButton text={value} label={'--' + name} />
    </span>
  )
}

// Measure the same stylesheet as the previews. No second palette or pixel scale to keep in sync.
function useTokenValues() {
  const [values, setValues] = useState<Record<string, string>>({})
  const read = useCallback((root: HTMLElement | null) => {
    if (!root) return
    const style = getComputedStyle(root)
    const result: Record<string, string> = {}
    for (const [key] of colors)
      result[key] = style
        .getPropertyValue('--color-' + key)
        .trim()
        .toUpperCase()
    for (const [key] of sizes) {
      result[key] = style.getPropertyValue('--control-' + key).trim()
      result['icon-' + key] = style.getPropertyValue('--icon-' + key).trim()
    }
    result.stroke = style.getPropertyValue('--icon-stroke').trim()
    for (const n of spaces) result['space-' + n] = style.getPropertyValue('--space-' + n).trim()
    for (const [role] of typeRoles) {
      const sample = root.querySelector('[data-role="' + role + '"]')!
      const computed = getComputedStyle(sample)
      result[role] = [computed.fontSize, computed.lineHeight].map((v) => parseFloat(v)).join(' / ')
      result[role + '-weight'] = computed.fontWeight
    }
    setValues(result)
  }, [])
  return { values, read }
}

function FieldStates() {
  const [state, setState] = useState('default')
  const [value, setValue] = useState('SF-2027-001')
  return (
    <Card title="Alan durumları">
      <Stack>
        <Select
          label="Durum"
          value={state}
          options={[
            ['default', 'Normal'],
            ['invalid', 'Hatalı'],
            ['readOnly', 'Salt okunur'],
            ['disabled', 'Devre dışı'],
          ]}
          onChange={(event) => setState(event.target.value)}
        />
        <Input
          label="Referans"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={state === 'disabled'}
          readOnly={state === 'readOnly'}
          error={state === 'invalid' ? 'Bu referans zaten kullanılıyor.' : undefined}
          hint={
            state === 'disabled'
              ? 'Form gönderimine katılmaz.'
              : state === 'readOnly'
                ? 'Değiştirilemez, form ile gönderilir.'
                : 'Odak halkasını görmek için Tab ile alana geçin.'
          }
        />
      </Stack>
    </Card>
  )
}

export default function Foundations() {
  const { values, read } = useTokenValues()
  const [reset, setReset] = useState(0)
  return (
    <section ref={read} className="foundations" aria-label="Tasarım temelleri">
      <PageHeader
        title="Temeller"
        actions={
          <Button size="small" icon="rotate-ccw" onClick={() => setReset((n) => n + 1)}>
            Örnekleri sıfırla
          </Button>
        }
      />
      <p className="fd-intro muted">
        Bir değişkenin adına tıklayarak CSS karşılığını kopyalayın. Boyutlar Klasik ve Ferah görünümde
        aynıdır.
      </p>
      <Stack key={reset}>
        <Grid className="fd-grid">
          <Card
            title="Kontrol boyutları"
            extra={
              <LinkButton size="small" href={entryUrl('Input', '', 'InputSizes')} icon="code-2">
                Örnek
              </LinkButton>
            }
          >
            <div className="fd-sizes">
              {sizes.map(([size, label]) => (
                <Form
                  className="fd-size"
                  key={size}
                  aria-label={label + ' boy'}
                  onSubmit={(e) => e.preventDefault()}
                >
                  <div>
                    <b>{label}</b>
                    <small className="muted">{values[size]}</small>
                  </div>
                  <Input
                    aria-label={label + ' tutar'}
                    size={size}
                    defaultValue="1.250,00"
                    inputMode="decimal"
                  />
                  <Select
                    aria-label={label + ' para birimi'}
                    size={size}
                    options={['TRY', 'USD', 'EUR']}
                  />
                  <Button
                    icon="rotate-ccw"
                    type="reset"
                    aria-label={label + ' satırı sıfırla'}
                    size={size}
                  />
                </Form>
              ))}
            </div>
            <div className="fd-controls">
              {sizes.map(([size]) => (
                <Variable key={size} name={'control-' + size} />
              ))}
            </div>
          </Card>
          <Card title="Tipografi" extra={<Badge tone="neutral">Inter</Badge>}>
            {typeRoles.map(([key, example, label]) => (
              <div key={key} className="fd-type">
                <span data-role={key} title={label}>
                  {example}
                </span>
                <span className="muted number">
                  {values[key]} · {values[key + '-weight']}
                </span>
                <Variable name={'text-' + key} />
              </div>
            ))}
          </Card>
        </Grid>
        <Card
          title="Alan genişlikleri"
          extra={
            <LinkButton size="small" href={entryUrl('Input', '', 'InputWidths')} icon="code-2">
              Genişlik örneği
            </LinkButton>
          }
        >
          <Grid variant="wrap">
            <Input label="Küçük · 200 px" fieldWidth="small" defaultValue="SF-2027-001" />
            <Input label="Orta · 416 px" fieldWidth="medium" defaultValue="Atlas Yapı" />
          </Grid>
          <div className="fd-controls">
            <Variable name="field-width-small" />
            <Variable name="field-width-medium" />
          </div>
        </Card>
        <Card title="Anlamsal renkler">
          <div className="fd-colors">
            {colors.map(([key, name, usage]) => (
              <div className="fd-color" key={key} data-color={key}>
                <div className="fd-swatch">
                  <span>{usage}</span>
                </div>
                <div className="between">
                  <b>{name}</b>
                  <small className="muted">{values[key]}</small>
                </div>
                <Variable name={'color-' + key} />
              </div>
            ))}
          </div>
        </Card>
        <Grid className="fd-grid">
          <Card title="Boşluklar" extra={<Badge tone="neutral">4 px taban</Badge>}>
            {spaces.map((n) => (
              <div className="fd-space" key={n} data-space={n}>
                <Variable name={'space-' + n} />
                <div aria-hidden="true">
                  <i />
                  <i />
                </div>
                <span className="muted number">{values['space-' + n]}</span>
              </div>
            ))}
          </Card>
          <Card title="Kenarlar ve gölgeler">
            <div className="fd-surfaces">
              {surfaces.map(([name, label]) => (
                <div key={name}>
                  <div data-surface={name}>{label}</div>
                  <Variable name={name} />
                </div>
              ))}
            </div>
          </Card>
          <Card
            title="Simgeler"
            extra={
              <LinkButton size="small" href={entryUrl('Icon')}>
                Simge dizini
              </LinkButton>
            }
          >
            {sizes.map(([key, label]) => (
              <div key={key} className="fd-icon">
                <Stack variant="actions">
                  <Icon name="receipt" size={key} />
                  <Icon name="calendar-days" size={key} />
                  <Icon name="pencil" size={key} />
                </Stack>
                <span>
                  {label} · {values['icon-' + key]}
                </span>
                <Variable name={'icon-' + key} />
              </div>
            ))}
            <div className="fd-stroke">
              <span className="muted">Çizgi kalınlığı · {values.stroke}</span>
              <Variable name="icon-stroke" />
            </div>
          </Card>
          <FieldStates />
        </Grid>
      </Stack>
    </section>
  )
}
