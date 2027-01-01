import { useState } from 'react'
import { Button, InfoGrid, Modal } from '@defter/ui'

export default function Example() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Kısayolları göster</Button>
      <Modal
        open={open}
        title="Klavye kısayolları"
        onClose={() => setOpen(false)}
        footer={
          <Button data-focus onClick={() => setOpen(false)}>
            Tamam
          </Button>
        }
      >
        <InfoGrid
          items={[
            ['Sonraki kontrol', 'Tab'],
            ['Önceki kontrol', 'Shift + Tab'],
            ['Kapat', 'Escape'],
          ]}
        />
      </Modal>
    </>
  )
}
