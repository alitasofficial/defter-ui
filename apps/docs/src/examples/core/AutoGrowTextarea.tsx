import { useState } from 'react'
import { AutoGrowTextarea, Button, Stack } from '@defter/ui'

export default function Example() {
  const [note, setNote] = useState('Gündem\nBirinci konu')

  return (
    <Stack>
      <AutoGrowTextarea
        label="Toplantı notu"
        hint="Enter ile yeni bir satır ekleyin."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        full
      />
      <Stack variant="actions">
        <Button disabled={!note} onClick={() => setNote('')}>
          Temizle
        </Button>
      </Stack>
    </Stack>
  )
}
