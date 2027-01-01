import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AutoGrowTextarea,
  Button,
  DefterProvider,
  EditableRows,
  Input,
  MoneyInput,
  Select,
} from '@defter/ui'
import '@defter/ui/styles.css'

const params = new URLSearchParams(location.search)

function Fixture() {
  const [rows, setRows] = useState([
    { id: 1, code: 'A', amount: '0' },
    { id: 2, code: 'B', amount: '3,25' },
  ])
  const nextId = useRef(3)
  const [changes, setChanges] = useState(0)
  const [submits, setSubmits] = useState(0)

  return (
    <DefterProvider density={params.has('wide') ? 'wide' : 'classic'}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSubmits((n) => n + 1)
        }}
        onKeyDown={(event) => {
          if (event.key === 'F2') setRows((current) => [...current].reverse())
        }}
      >
        <span id="hint">Belge tutarı</span>
        <EditableRows
          label="Kalemler"
          rows={rows}
          rowKey={(row) => row.id}
          createRow={() => ({
            id: params.has('duplicate') ? 2 : nextId.current++,
            code: '',
            amount: '',
          })}
          onChange={(next) => {
            setChanges((n) => n + 1)
            if (!params.has('reject')) setRows(params.has('sort') ? next.toReversed() : next)
          }}
          minRows={Number(params.get('min') ?? 0)}
          maxRows={Number(params.get('max') ?? 5)}
          canRemoveRow={(row) => !(params.has('keep') && row.id === 1)}
          enterNavigation={params.has('fast')}
          columns={
            params.has('legacy')
              ? undefined
              : [
                  { key: 'code', paste: (row, code) => ({ ...row, code }) },
                  {
                    key: 'amount',
                    error: (row) => (row.amount === '12,' ? 'Tutarı tamamlayın.' : undefined),
                    paste: (row, amount) => (amount === '!' ? null : { ...row, amount }),
                  },
                ]
          }
          renderRow={(row, { cell, update }) => (
            <>
              <Input
                label={'Kod ' + row.id}
                {...(!params.has('legacy') && cell('code'))}
                value={row.code}
                onKeyDown={(event) => {
                  if (params.has('prevent') && event.key === 'Enter') event.preventDefault()
                }}
                onChange={(e) => update({ ...row, code: e.target.value })}
              />
              {params.has('skip') && (
                <>
                  <Input disabled label="Kullanılamaz" />
                  <Input readOnly label="Sabit" value="7" />
                  <Input hidden />
                  <Button>Yardımcı</Button>
                </>
              )}
              <MoneyInput
                {...(!params.has('legacy') && cell('amount'))}
                label={'Tutar ' + row.id}
                aria-describedby="hint"
                readOnly={row.id === 2 && params.has('lock')}
                disabled={row.id === 2 && params.has('disabled')}
                value={row.amount}
                onChange={(amount) => update({ ...row, amount })}
              />
              {params.has('other') && (
                <>
                  <Select label={'Birim ' + row.id} options={['Kutu', 'Paket']} />
                  <AutoGrowTextarea label={'Açıklama ' + row.id} />
                </>
              )}
              {params.has('long') && <Input label={'Dağıtım ve ambalaj açıklaması '.repeat(4)} />}
            </>
          )}
        />
        <Button type="submit">Gönder</Button>
      </form>
      <output data-testid="changes">{changes}</output>
      <output data-testid="submits">{submits}</output>
    </DefterProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Fixture />)
