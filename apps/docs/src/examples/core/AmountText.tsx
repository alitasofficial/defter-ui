import { useState } from 'react'
import { AmountText, Checkbox, Stack } from '@defter/ui'

export default function Example() {
  const [parentheses, setParentheses] = useState(false)

  return (
    <Stack>
      <Checkbox
        label="Negatif tutarı parantezle göster"
        checked={parentheses}
        onChange={(e) => setParentheses(e.target.checked)}
      />
      <output>
        Fark:{' '}
        <AmountText
          value="-1234.50"
          currency="TRY"
          negativeDisplay={parentheses ? 'parentheses' : 'minus'}
        />
      </output>
    </Stack>
  )
}
