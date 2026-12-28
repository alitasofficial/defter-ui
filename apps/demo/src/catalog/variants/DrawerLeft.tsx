import { Button, Drawer } from '@defter/ui'
import { useState } from 'react'

export default function Example({ narrow }: { narrow?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button icon="panel-left-open" onClick={() => setOpen(true)}>
        Paneli aç
      </Button>
      <Drawer
        open={open}
        side={narrow ? 'bottom' : 'left'}
        title="Bilgi"
        onClose={() => setOpen(false)}
        footer={<Button onClick={() => setOpen(false)}>Tamam</Button>}
      >
        <p>Paneli kapatmak için başlığı sürükleyebilir veya Esc tuşuna basabilirsiniz.</p>
      </Drawer>
    </>
  )
}
