import { useState } from 'react'
import { DateRange, Grid, Stack } from '@defter/ui'

export default function Example() {
  const [range, setRange] = useState({ from: '2027-05-10', to: '2027-05-14' })
  const { from, to } = range

  return (
    <Stack>
      <Grid variant="wrap">
        <DateRange labels={['İlk gün', 'Son gün']} value={range} onChange={setRange} required />
      </Grid>
      <output>{from && to && from <= to ? from + ' – ' + to : 'Geçerli bir aralık seçin.'}</output>
    </Stack>
  )
}
