import { useRef, useState } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import {
  Accordion,
  DefterProvider,
  Field,
  FileInput,
  Input,
  MultiSelect,
  PasswordInput,
  Progress,
  RadioGroup,
  Switch,
  VisuallyHidden,
  type ChoiceOption,
} from '@defter/ui'
import '@defter/ui/styles.css'

const options: readonly ChoiceOption[] = [
  { value: 'locked', label: 'Kilitli', disabled: true },
  [0, 'İzmir'],
  { value: 'skip', label: 'Kapalı', disabled: true },
  ['east', 'Iğdır'],
]
const cities: readonly ChoiceOption[] = [
  ...options,
  ...Array.from({ length: 10000 }, (_, i) => ['key-' + i, 'Şehir ' + i] as const),
]
const long = 'ÇokUzunTürkçeBirSeçenekVeKapsayıcıyaGöreSatırDeğiştirenBirAçıklama'

function Fields() {
  const [issue, setIssue] = useState(false)
  const [count, setCount] = useState(0)
  const [cancel, setCancel] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const pass = useRef<HTMLInputElement>(null)
  const radio = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLInputElement>(null)
  return (
    <form
      className="stack"
      onReset={(event) => {
        if (cancel) event.preventDefault()
      }}
    >
      <RadioGroup name="city" label="Şehir" options={options} required ref={radio} hint="Birini seçin" />
      <Switch label="Bildirim" name="alerts" ref={toggle} required />
      <Field label="Parola" id="pass" hint="Güçlü olmalı" required>
        <PasswordInput
          name="pass"
          ref={pass}
          autoComplete="new-password"
          onChange={(event) => setIssue(event.target.value.length === 1)}
          error={issue ? 'Kısa' : undefined}
        />
      </Field>
      <Field label="Dosya" id="file" required>
        <FileInput
          ref={file}
          name="files"
          multiple
          accept=".pdf"
          error={issue ? 'Kontrol edin' : undefined}
          onChange={(event) => setCount(event.target.files?.length ?? 0)}
        />
      </Field>
      <output data-testid="file-count">{count}</output>
      <button type="button" onClick={() => setCancel(!cancel)}>
        Sıfırlamayı değiştir
      </button>
      <button type="reset">Sıfırla</button>
      <button type="button" onClick={() => radio.current?.focus()}>
        Şehre git
      </button>
      <button type="button" onClick={() => toggle.current?.focus()}>
        Anahtara git
      </button>
      <button type="button" onClick={() => pass.current?.focus()}>
        Parolaya git
      </button>
      <button type="button" onClick={() => file.current?.focus()}>
        Dosyaya git
      </button>
    </form>
  )
}

function Searches() {
  const [escape, setEscape] = useState(0)
  const [cancel, setCancel] = useState(false)
  const [error, setError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  return (
    <div
      className="stack"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setEscape(escape + 1)
      }}
    >
      <form
        id="search"
        onSubmit={(event) => event.preventDefault()}
        onReset={(event) => {
          if (cancel) event.preventDefault()
        }}
      />
      <Field id="many" label="Bölgeler" required hint="Şehir adı" error={error ? 'Düzeltin' : undefined}>
        <MultiSelect ref={input} options={cities} name="regions" form="search" />
      </Field>
      <button type="button" onClick={() => input.current?.focus()}>
        Aramaya git
      </button>
      <button type="button" onClick={() => setError(!error)}>
        Hata değiştir
      </button>
      <button type="reset" form="search">
        Sıfırla
      </button>
      <button type="button" onClick={() => setCancel(!cancel)}>
        İptal kipini değiştir
      </button>
      <output data-testid="escape">{escape}</output>
    </div>
  )
}

function Fixed() {
  const [last, setLast] = useState('')
  return (
    <form className="stack">
      <MultiSelect
        label="Sabit"
        options={options}
        name="fixed"
        value={['0']}
        onChange={(keys) => setLast(keys.join(','))}
      />
      <MultiSelect
        label="Taslak"
        options={options}
        name="draft"
        defaultValue={['locked', 'gone', '0']}
      />
      <MultiSelect label="Salt" readOnly options={options} name="readonly" defaultValue={['0']} />
      <MultiSelect label="Pasif" disabled options={options} name="disabled" defaultValue={['0']} />
      <Switch label="Kilitli anahtar" name="read-only-switch" readOnly defaultChecked />
      <Switch label="Pasif anahtar" disabled name="disabled-switch" defaultChecked />
      <RadioGroup
        label="Kilitli şehir"
        readOnly
        name="read-only-radio"
        options={options}
        defaultValue={0}
      />
      <RadioGroup
        label="Sabit şehir"
        name="fixed-radio"
        options={options}
        value={0}
        onChange={setLast}
      />
      <PasswordInput
        label="Sabit parola"
        name="fixed-pass"
        value="sabit"
        onChange={(event) => setLast(event.target.value)}
      />
      <output data-testid="last">{last}</output>
      <button type="reset">Sıfırla</button>
    </form>
  )
}

function Sections() {
  const [submitted, setSubmitted] = useState(false)
  const [panels, setPanels] = useState(['one'])
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault()
        setSubmitted(true)
      }}
    >
      <Accordion
        label="Düzenle"
        items={[
          { value: 'start', label: 'İlk', content: <Input name="a" label="Ad" required /> },
          { value: 'disabled', label: 'Kilitli', disabled: true, content: 'Kilitli alan' },
          { value: 'end', label: 'Son', content: <Input name="b" label="Soyad" required /> },
        ]}
      />
      <Accordion
        label="Çoklu bölümler"
        multiple
        value={panels}
        onChange={setPanels}
        items={[
          { value: 'one', label: 'Bir', content: 'Birinci bölüm' },
          { value: 'two', label: 'İki', content: 'İkinci bölüm' },
        ]}
      />
      <button type="submit">Kaydet</button>
      {submitted && <span>Gönderildi</span>}
    </form>
  )
}

function Layout() {
  return (
    <div className="stack">
      <MultiSelect label="Alan" fieldWidth="medium" options={[long, 'Kısa']} defaultValue={[long]} />
      <RadioGroup label={long} options={[long, 'Kısa']} orientation="horizontal" name="narrow" />
      <Switch label={long} defaultChecked />
      <FileInput label="Dosya" fieldWidth="small" multiple />
      <PasswordInput label="Parola" size="large" />
      <Progress label="İçe aktarım" value={1} max={4} />
      <Progress label="Bekliyor" />
      <Accordion
        items={[
          { value: 'note', label: 'Ayrıntılar', content: <Input label="Alt not" /> },
          { value: 'more', label: long, content: long },
        ]}
      />
      <button type="button">
        <VisuallyHidden>Yalnız okura</VisuallyHidden>
      </button>
      <VisuallyHidden>
        <a href="#root">Yardım</a>
      </VisuallyHidden>
    </div>
  )
}

export function Fixture({ params }: { params: URLSearchParams }) {
  const mode = params.get('view')
  return (
    <DefterProvider
      locale={params.get('lang') ?? 'tr-TR'}
      density={params.has('wide') ? 'wide' : 'classic'}
    >
      {mode === 'sizes' ? (
        <div data-testid="sizes">
          {(['small', 'default', 'large'] as const).map((size) => (
            <MultiSelect
              key={size}
              size={size}
              label={size}
              options={options}
              defaultValue={['0']}
              disabled
            />
          ))}
        </div>
      ) : mode === 'fields' ? (
        <Fields />
      ) : mode === 'multi' ? (
        <Searches />
      ) : mode === 'fixed' ? (
        <Fixed />
      ) : mode === 'accordion' ? (
        <Sections />
      ) : (
        <Layout />
      )}
    </DefterProvider>
  )
}

if (typeof document !== 'undefined') {
  const host = document.getElementById('root')!
  const component = <Fixture params={new URLSearchParams(location.search)} />
  if (host.hasChildNodes()) hydrateRoot(host, component)
  else createRoot(host).render(component)
}
