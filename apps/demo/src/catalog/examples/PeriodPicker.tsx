import { useState } from 'react'
import { PeriodPicker } from '@defter/ui'

export default function Example() {
  const [value, setValue] = useState('2026-Q1')
  return (
    <PeriodPicker
      label="Rapor dönemi"
      year={2026}
      kinds={['quarter', 'year']}
      value={value}
      onChange={setValue}
    />
  )
}
