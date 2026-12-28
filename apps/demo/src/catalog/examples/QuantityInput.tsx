import { useState } from 'react'
import { QuantityInput } from '@defter/ui'

export default function Example() {
  const [text, setText] = useState('12,375')
  return <QuantityInput label="Hacim" unit="m³" min={0} value={text} onChange={setText} />
}
