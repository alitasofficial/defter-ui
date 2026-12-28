import { DateRange, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [period, setPeriod] = useState({ from: '2026-01-01', to: '2026-12-31' })
  return (
    <Stack variant="filters">
      <DateRange value={period} onChange={setPeriod} />
    </Stack>
  )
}
