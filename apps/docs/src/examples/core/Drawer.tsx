import { useState } from 'react'
import { Button, Drawer, InfoGrid } from '@defter/ui'

export default function Example() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button icon="file-text" onClick={() => setOpen(true)}>
        Dosya ayrıntıları
      </Button>
      <Drawer
        title="Plan.pdf"
        side="right"
        open={open}
        onClose={() => setOpen(false)}
        footer={
          <Button data-focus onClick={() => setOpen(false)}>
            Listeye dön
          </Button>
        }
      >
        <InfoGrid
          items={[
            ['Sayfa sayısı', 6],
            ['Boyut', '84 KB'],
            ['Konum', 'Belgeler'],
          ]}
        />
      </Drawer>
    </>
  )
}
