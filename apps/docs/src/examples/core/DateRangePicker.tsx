import { useState } from 'react'
import { DateRangePicker, Stack, type DateRangeSelection } from '@defter/ui'

export default function Example() {
  const [range, setRange] = useState<DateRangeSelection>({ from: '', to: '' })
  const { from, to } = range

  return (
    <Stack variant="actions">
      <DateRangePicker label="Dönem" value={range} onChange={setRange} />
      <output>
        {from || to ? (from || 'Başlangıç yok') + ' – ' + (to || 'Bitiş yok') : 'Tüm zamanlar'}
      </output>
    </Stack>
  )
}
