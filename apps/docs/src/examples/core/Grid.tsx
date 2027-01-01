import { useState } from 'react'
import { Grid, InfoGrid, Input, Stack } from '@defter/ui'

export default function Example() {
  const [first, setFirst] = useState('Deniz')
  const [last, setLast] = useState('Kaya')

  return (
    <Stack>
      <Grid variant="wrap">
        <Input label="Ad" fieldWidth="small" value={first} onChange={(e) => setFirst(e.target.value)} />
        <Input label="Soyad" fieldWidth="small" value={last} onChange={(e) => setLast(e.target.value)} />
      </Grid>
      <InfoGrid
        items={[
          [
            'İmza',
            <output>
              {first} {last}
            </output>,
          ],
        ]}
      />
    </Stack>
  )
}
