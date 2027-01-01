import { useState } from 'react'
import { Badge, Checkbox, Stack } from '@defter/ui'

export default function Example() {
  const [done, setDone] = useState(false)

  return (
    <Stack variant="actions">
      <Checkbox label="Kontrol tamamlandı" checked={done} onChange={(e) => setDone(e.target.checked)} />
      <output>
        <Badge tone={done ? 'success' : 'warning'}>{done ? 'Hazır' : 'Kontrol bekliyor'}</Badge>
      </output>
    </Stack>
  )
}
