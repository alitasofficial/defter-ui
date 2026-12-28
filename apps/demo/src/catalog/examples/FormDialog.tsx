import { Button, FormDialog, Input, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Merkez depo')
  return (
    <Stack variant="actions">
      <Button icon="pencil" onClick={() => setOpen(true)}>
        Depoyu düzenle
      </Button>
      <output>{name}</output>
      <FormDialog
        open={open}
        title="Depo bilgileri"
        submitLabel="Depoyu kaydet"
        onClose={() => setOpen(false)}
        onSubmit={(event) => {
          setName(String(new FormData(event.currentTarget).get('name')).trim())
          setOpen(false)
        }}
      >
        <Input label="Depo adı" name="name" defaultValue={name} required pattern=".*\S.*" />
      </FormDialog>
    </Stack>
  )
}
