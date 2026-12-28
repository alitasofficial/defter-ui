import {
  AutoGrowTextarea,
  Checkbox,
  Combobox,
  Input,
  InputGroup,
  MoneyInput,
  QuantityInput,
  Stack,
} from '@defter/ui'
import { useState } from 'react'

type Draft = { text: string; value: number | null }
const money = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const display = (cents: number | null) => (cents === null ? '' : money.format(cents / 100))

export default function Example() {
  const [stretch, setStretch] = useState(true)
  const [description, setDescription] = useState(
    '5×10×400 cm · 700 adet · 14,000 m³\n10×10×400 cm · 250 adet · 10,000 m³',
  )
  const [quantity, setQuantity] = useState<Draft>({ text: '24', value: 24 })
  const [price, setPrice] = useState<Draft>({ text: '13.500,00', value: 13500 })
  const [rate, setRate] = useState('20')
  const subtotal =
    quantity.value === null || price.value === null
      ? null
      : Math.round((quantity.value * price.value + Number.EPSILON) * 100)
  const tax = subtotal === null ? null : Math.round((subtotal * Number(rate)) / 100)
  const total = subtotal === null || tax === null ? null : subtotal + tax

  return (
    <Stack>
      <Checkbox
        label="Alanları satır yüksekliğine uydur"
        checked={stretch}
        onChange={(event) => setStretch(event.target.checked)}
      />
      <div className="grouped-line">
        <AutoGrowTextarea
          label="Açıklama"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <QuantityInput
          label="Miktar"
          value={quantity.text}
          onChange={(text, value) => setQuantity({ text, value })}
          unit="m³"
          min={0}
          stretch={stretch}
        />
        <MoneyInput
          label="Birim fiyat"
          value={price.text}
          onChange={(text, value) => setPrice({ text, value })}
          min={0}
          currency="TRY"
          currencyDisplay="code"
          stretch={stretch}
        />
        <InputGroup suffix="TRY" stretch={stretch}>
          <Input
            label="Ara toplam"
            className="right"
            readOnly
            value={display(subtotal)}
            placeholder="—"
          />
        </InputGroup>
        <Combobox
          label="KDV"
          stretch={stretch}
          value={rate}
          onChange={setRate}
          placeholder="KDV yok"
          options={[
            ['0', 'KDV %0'],
            ['1', 'KDV %1'],
            ['10', 'KDV %10'],
            ['20', 'KDV %20'],
          ]}
        />
        <MoneyInput
          label="KDV tutarı"
          readOnly
          value={display(tax)}
          placeholder="—"
          currency="TRY"
          currencyDisplay="code"
          stretch={stretch}
        />
        <MoneyInput
          label="Satır toplamı"
          readOnly
          value={display(total)}
          placeholder="—"
          currency="TRY"
          currencyDisplay="code"
          stretch={stretch}
        />
      </div>
    </Stack>
  )
}
