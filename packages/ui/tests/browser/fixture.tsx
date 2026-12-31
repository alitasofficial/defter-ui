import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AutoGrowTextarea,
  Button,
  DataTable,
  DateInput,
  Field,
  Form,
  Grid,
  Input,
  InputGroup,
  MoneyInput,
  Select,
  Stack,
} from '@defter/ui'
import '@defter/ui/styles.css'

function Fields() {
  const [error, setError] = useState(false)
  const [draft, setDraft] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState('')
  const message = error ? 'Düzeltin' : undefined
  return (
    <Form layout="vertical">
      <Grid variant="fields">
        <Input
          aria-label="Yalın"
          error={message}
          onChange={(event) => setError(event.target.value.length === 1)}
        />
        <InputGroup prefix="A" suffix="B">
          <Input
            aria-label="Gruplu"
            value={draft}
            hint={draft ? 'Numara' : undefined}
            onChange={(event) => setDraft(event.target.value)}
          />
        </InputGroup>
        <AutoGrowTextarea aria-label="Not" error={message} />
        <Select aria-label="Birim" options={['Adet', 'Kutu']} error={message} />
      </Grid>
      <Field label="Bedel" hint="Vergi dahil" required>
        <MoneyInput name="amount" value={amount} onChange={setAmount} aria-describedby="ext" />
      </Field>
      <span id="ext">Belge tutarı</span>
      <Field id="due" label="Vade" required>
        <DateInput name="date" value={date} onChange={setDate} />
      </Field>
      <Stack variant="fields">
        <Button size="small">Küçük</Button>
        <Button>Normal</Button>
        <Button size="large">Büyük</Button>
      </Stack>
    </Form>
  )
}

function Columns() {
  const [hidden, setHidden] = useState([0, 1])
  return (
    <DataTable
      label="Kayıtlar"
      columns={[
        { label: 'Birinci', get: (row) => row.code },
        { label: 'İkinci', get: (row) => row.name },
      ]}
      rows={[{ code: 'KAPALI-27', name: 'AÇIK-41' }]}
      rowKey={(row) => row.code}
      hiddenColumns={hidden}
      onHiddenChange={setHidden}
    />
  )
}

function Selection() {
  const [state, setState] = useState<'first' | 'hidden' | 'last'>('first')
  return (
    <Stack>
      <Button onClick={() => setState(state === 'first' ? 'hidden' : 'last')}>Sonraki durum</Button>
      <DataTable
        label="Tekil seçim"
        selectable
        columns={[{ label: 'Başlık', get: (row) => row.name }]}
        rows={state === 'hidden' ? [] : [{ id: 'key', name: state === 'first' ? 'Önceki' : 'Sonraki' }]}
        rowKey={(row) => row.id}
        hiddenColumns={state === 'hidden' ? [0] : []}
      />
    </Stack>
  )
}

const params = new URLSearchParams(location.search)
const host = document.getElementById('root')!
host.dataset.defterUi = params.get('mode') ?? ''
createRoot(host).render(
  params.has('selection') ? <Selection /> : params.has('columns') ? <Columns /> : <Fields />,
)
