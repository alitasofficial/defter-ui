import { Button, ConfirmDialog, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [cancelled, setCancelled] = useState(false)
  return (
    <Stack variant="actions">
      <Button
        variant={cancelled ? 'default' : 'danger'}
        onClick={() => (cancelled ? setCancelled(false) : setOpen(true))}
      >
        {cancelled ? 'İptali geri al' : 'Siparişi iptal et'}
      </Button>
      <output>SP-104 · {cancelled ? 'İptal edildi' : 'Bekliyor'}</output>
      <ConfirmDialog
        open={open}
        title="Sipariş iptal edilsin mi?"
        confirmLabel="İptali onayla"
        danger
        onClose={() => setOpen(false)}
        onConfirm={() => {
          setCancelled(true)
          setOpen(false)
        }}
      >
        SP-104 numaralı sipariş bekleyenler listesinden çıkarılacak.
      </ConfirmDialog>
    </Stack>
  )
}
