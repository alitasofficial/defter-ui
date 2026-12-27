import { useState } from 'react'
import { Modal, Button, Input } from '../../components'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Örnek şirket')
  return (
    <>
      <Button icon="pencil" onClick={() => setOpen(true)}>
        {name}
      </Button>
      <Modal
        open={open}
        title="Şirket adını düzenle"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Vazgeç</Button>
            <Button type="submit" variant="primary" form="company-demo">
              Kaydet
            </Button>
          </>
        }
      >
        <form
          id="company-demo"
          onSubmit={(e) => {
            e.preventDefault()
            setName(String(new FormData(e.currentTarget).get('name')).trim() || name)
            setOpen(false)
          }}
        >
          <Input label="Şirket adı" name="name" defaultValue={name} required />
        </form>
      </Modal>
    </>
  )
}
