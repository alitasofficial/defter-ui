import { StrictMode, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { DateInput, DecimalInput, DefterProvider, MultiSelect, PeriodPicker } from '@defter/ui'
import { parseDecimalDraft } from '@defter/ui/utils'
import '@defter/ui/styles.css'

const first = { id: '2024', label: '2024', from: '2024-01-01', to: '2024-12-31' }
const next = { id: '2025', label: '2025', from: '2025-01-01', to: '2025-12-31' }

export function Fixture() {
  const [english, setEnglish] = useState(false)
  const [date, setDate] = useState('')
  const [iso, setIso] = useState<string | null>(null)
  const [amount, setAmount] = useState(parseDecimalDraft(''))
  const [switchOnBlur, setSwitchOnBlur] = useState(false)
  const [period, setPeriod] = useState(first.id)
  const [closed, setClosed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [locked, setLocked] = useState(true)
  const [keys, setKeys] = useState(['a', 'b', 'c', 'locked'])
  return (
    <StrictMode>
      <DefterProvider locale={english ? 'en-US' : 'tr-TR'}>
        <button onClick={() => setEnglish(!english)}>Dil değiştir</button>
        <button onClick={() => setSwitchOnBlur(true)}>Çıkışta İngilizce</button>
        <form id="finance" data-iso={iso} data-normalized={amount.normalized}>
          <DateInput
            label="Tarih"
            name="date"
            value={date}
            onChange={(text, day) => {
              setDate(text)
              setIso(day)
            }}
            onBlur={() => switchOnBlur && setEnglish(true)}
          />
          <DecimalInput
            label="Tutar"
            name="amount"
            precision={3}
            max="2"
            value={amount.text}
            onDecimalChange={setAmount}
          />
        </form>
        <button onClick={() => setLoading(!loading)}>Liste değiştir</button>
        <button onClick={() => setClosed(!closed)}>Dönemi değiştir</button>
        <form id="period">
          <PeriodPicker
            name="period"
            required
            periods={loading ? [] : [{ ...first, disabled: closed }, next]}
            value={period}
            onChange={setPeriod}
          />
        </form>
        <button onClick={() => setLocked(false)}>Kilidi aç</button>
        <form id="multi">
          <MultiSelect
            label="Bölgeler"
            name="region"
            options={
              loading ? [] : ['a', 'b', 'c', { value: 'locked', label: 'İzmir', disabled: locked }]
            }
            value={keys}
            onChange={setKeys}
          />
        </form>
      </DefterProvider>
    </StrictMode>
  )
}

if (typeof document !== 'undefined') hydrateRoot(document.getElementById('root')!, <Fixture />)
