import { useState } from 'react'
import { AmountText, MoneyInput, Stack } from '@defter/ui'

export default function Example() {
  const [text, setText] = useState('1.250,50')
  const [amount, setAmount] = useState<number | null>(1250.5)
  return (
    <Stack>
      <MoneyInput
        label="Tahsilat"
        min={0}
        value={text}
        onChange={(draft, value) => {
          setText(draft)
          setAmount(value)
        }}
      />
      <output>{amount !== null && <AmountText value={amount} />}</output>
    </Stack>
  )
}
