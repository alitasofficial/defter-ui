import { useState } from 'react'
import { Button, ConfirmDialog, Stack } from '@defter/ui'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [archived, setArchived] = useState(false)

  return (
    <Stack variant="actions">
      <Button onClick={() => (archived ? setArchived(false) : setOpen(true))}>
        {archived ? 'Geri al' : 'Arşive taşı'}
      </Button>
      <output>Plan.pdf · {archived ? 'Arşivde' : 'Belgelerde'}</output>
      <ConfirmDialog
        open={open}
        title="Dosya arşive taşınsın mı?"
        cancelLabel="İptal"
        confirmLabel="Arşive taşı"
        onClose={() => setOpen(false)}
        onConfirm={() => {
          setArchived(true)
          setOpen(false)
        }}
      >
        Plan.pdf artık Belgeler klasöründe görünmeyecek. Bu işlemi geri alabilirsiniz.
      </ConfirmDialog>
    </Stack>
  )
}
