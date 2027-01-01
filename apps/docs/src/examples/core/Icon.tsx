import { useId, useState } from 'react'
import { Button, Icon, Stack } from '@defter/ui'

export default function Example() {
  const [open, setOpen] = useState(false)
  const detailsId = useId()

  return (
    <Stack>
      <Stack variant="actions">
        <Button aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size="small" />
          Dosya bilgileri
        </Button>
      </Stack>
      <span id={detailsId} hidden={!open}>
        Metin belgesi · 8 KB
      </span>
    </Stack>
  )
}
