import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AmountText,
  DateInput,
  DecimalInput,
  DefterProvider,
  Field,
  MoneyInput,
  NumberText,
  PercentageInput,
  QuantityInput,
} from '@defter/ui'
import { parseDecimalDraft } from '@defter/ui/utils'
import '@defter/ui/styles.css'

const params = new URLSearchParams(location.search)
const en = params.has('en')

function Finance() {
  const amount = useRef<HTMLInputElement>(null)
  const date = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(parseDecimalDraft(''))
  const [parsed, setParsed] = useState<number | null>(null)
  const [legacy, setLegacy] = useState('')
  const [quantity, setQuantity] = useState(parseDecimalDraft(''))
  const [unitPrice, setUnitPrice] = useState(false)
  const [unit, setUnit] = useState(true)
  const [yen, setYen] = useState('')
  const [day, setDay] = useState('')
  const [iso, setIso] = useState<string | null>(null)
  return (
    <DefterProvider
      density={params.has('wide') ? 'wide' : 'classic'}
      locale={en ? 'en-US' : 'tr-TR'}
      defaults={{
        MoneyInput: { currency: en ? 'USD' : 'TRY', currencyDecimals: { JPY: 0 } },
        DecimalInput: { decimals: 4 },
      }}
      messages={{ 'financial.negative': 'Eksi kabul edilmez' }}
    >
      <form
        onSubmit={(e) => e.preventDefault()}
        data-status={draft.status}
        data-normalized={draft.normalized}
        data-parsed={String(parsed)}
        data-iso={iso}
      >
        <Field label="Belge tutarı" id="amount" required hint="Vergi dahil">
          <MoneyInput
            ref={amount}
            name="amount"
            aria-describedby="external"
            showUnit={unit}
            usage={unitPrice ? 'unitPrice' : 'payment'}
            value={draft.text}
            onChange={(_, number) => setParsed(number)}
            onDecimalChange={setDraft}
            negativeDisplay="parentheses"
          />
        </Field>
        <span id="external">Belge toplamı</span>
        <button type="button" onClick={() => amount.current?.focus()}>
          Tutara git
        </button>
        <button type="button" onClick={() => setUnitPrice(!unitPrice)}>
          Türü değiştir
        </button>
        <button type="button" onClick={() => setUnit(!unit)}>
          Birimi değiştir
        </button>
        <p>
          <AmountText data-testid="amount" value={draft.normalized} negativeDisplay="parentheses" />
        </p>
        <p>
          <NumberText data-testid="number" value={draft.normalized} />
        </p>
        <DecimalInput label="Eski sayı" value={legacy} onChange={setLegacy} />
        <DecimalInput
          label="Yüksek hassasiyetli dönüştürme oranı"
          precision={30}
          min="0.000000000000000000000000000001"
          max="1.000000000000000000000000000001"
          allowNegative={false}
          value={quantity.text}
          onDecimalChange={setQuantity}
        />
        <MoneyInput label="Yen" currency="JPY" value={yen} onChange={setYen} />
        <Field label="Vade" required>
          <DateInput
            ref={(node) => {
              date.current = node
            }}
            name="date"
            min="2024-01-01"
            max="2024-12-31"
            value={day}
            onChange={(text, normalized) => {
              setDay(text)
              setIso(normalized)
            }}
          />
        </Field>
        <button type="button" onClick={() => date.current?.focus()}>
          Tarihe git
        </button>
        <QuantityInput name="qty" label="Miktar" unit="kg" value="0" readOnly />
        <PercentageInput name="tax" label="Vergi" value="4" disabled onChange={() => {}} />
      </form>
    </DefterProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Finance />)
