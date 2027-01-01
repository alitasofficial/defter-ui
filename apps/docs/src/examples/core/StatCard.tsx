import { useState } from 'react'
import { Checkbox, Grid, Stack, StatCard } from '@defter/ui'

export default function Example() {
  const [weekly, setWeekly] = useState(false)

  return (
    <Stack>
      <Checkbox label="Yalnız bu hafta" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} />
      <Grid variant="stats" aria-live="polite">
        <StatCard label="Eklenen dosya" value={weekly ? 8 : 46} />
        <StatCard label="Açılan klasör" value={weekly ? 2 : 12} />
      </Grid>
    </Stack>
  )
}
