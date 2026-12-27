import { useState } from 'react'
import { Modal, Button } from '../../components'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [deleted, setDeleted] = useState(false)
  return (
    <>
      {deleted ? (
        <Button icon="undo-2" onClick={() => setDeleted(false)}>
          Geri al
        </Button>
      ) : (
        <Button variant="danger" icon="trash-2" onClick={() => setOpen(true)}>
          Taslağı sil
        </Button>
      )}
      <Modal
        open={open}
        title="Taslak silinsin mi?"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Vazgeç</Button>
            <Button
              variant="danger"
              onClick={() => {
                setDeleted(true)
                setOpen(false)
              }}
            >
              Sil
            </Button>
          </>
        }
      >
        Yalnızca bu örnekteki taslak kaldırılacak.
      </Modal>
    </>
  )
}
