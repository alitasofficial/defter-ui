import { DateRangePicker, type DateRangeSelection } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [value, setValue] = useState<DateRangeSelection>({ from: '', to: '' })
  return <DateRangePicker label="Fatura tarihi" value={value} onChange={setValue} />
}
