import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Modal, Input, useDisplayMode } from '../../src/index.js'
import '../../src/styles/index.css'

function Mode({ name }: { name: string }) {
  const { mode, setMode } = useDisplayMode()
  return (
    <Button onClick={() => setMode(mode === 'classic' ? 'wide' : 'classic')}>
      {name} {mode}
    </Button>
  )
}
function Example() {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(true)
  return (
    <>
      {mounted && <Mode name="A" />}
      <Mode name="B" />
      <Button onClick={() => setMounted(false)}>Kaldır</Button>
      <Button onClick={() => setOpen(true)}>Katmanı aç</Button>
      <Modal
        open={open}
        title="Hareket"
        onClose={() => setOpen(false)}
        footer={<Button onClick={() => setOpen(false)}>Vazgeç</Button>}
      >
        <Input label="Örnek alan" />
      </Modal>
    </>
  )
}
createRoot(document.querySelector('main')!).render(
  <StrictMode>
    <Example />
  </StrictMode>,
)
