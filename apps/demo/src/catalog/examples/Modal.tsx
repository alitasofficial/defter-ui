import { Button, Form, Input, Modal } from '@defter/ui'
import { useState } from 'react'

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
        <Form
          id="company-demo"
          onSubmit={(e) => {
            e.preventDefault()
            setName(String(new FormData(e.currentTarget).get('name')).trim() || name)
            setOpen(false)
          }}
        >
          <Input label="Şirket adı" name="name" defaultValue={name} required />
        </Form>
      </Modal>
    </>
  )
}
