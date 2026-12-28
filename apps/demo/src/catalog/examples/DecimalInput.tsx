import { useState } from 'react'
import { DecimalInput } from '@defter/ui'

export default function Example() {
  const [text, setText] = useState('1.234,5678')
  return (
    <DecimalInput
      label="Döviz kuru"
      precision={6}
      min={0}
      value={text}
      onChange={setText}
      hint="1.234 bin iki yüz otuz dört, 1,234 ise bir tam binde iki yüz otuz dörttür."
    />
  )
}
