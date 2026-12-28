import { Button, Form, Input } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [name, setName] = useState('')
  return (
    <Form
      layout="vertical"
      onSubmit={(event) => {
        event.preventDefault()
        setName(String(new FormData(event.currentTarget).get('name')))
      }}
    >
      <Input name="name" label="Grup adı" placeholder="Finans" required />
      <Button type="submit" icon="check">
        Onayla
      </Button>
      {name && <output>{name} grubu seçildi.</output>}
    </Form>
  )
}
