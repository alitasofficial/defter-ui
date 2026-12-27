import { useState } from 'react'
import { DateRange } from '../../components'

export default function Example() {
  const [period, setPeriod] = useState({ from: '2026-01-01', to: '2026-12-31' })
  return (
    <div className="filters">
      <DateRange value={period} onChange={setPeriod} />
    </div>
  )
}
