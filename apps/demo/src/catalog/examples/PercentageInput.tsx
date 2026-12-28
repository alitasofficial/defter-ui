import { useState } from 'react'
import { PercentageInput } from '@defter/ui'

export default function Example() {
  const [text, setText] = useState('12,5')
  return (
    <PercentageInput
      label="Satır iskontosu"
      value={text}
      onChange={setText}
      min={0}
      max={100}
      hint="0 ile 100 arasında bir oran girin."
    />
  )
}
