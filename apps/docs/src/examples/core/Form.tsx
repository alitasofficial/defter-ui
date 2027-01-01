import { useState } from 'react'
import { Button, Form, InfoGrid, Input, Stack } from '@defter/ui'

export default function Example() {
  const [name, setName] = useState('')
  const [saved, setSaved] = useState('')

  return (
    <Form
      layout="vertical"
      onSubmit={(e) => {
        e.preventDefault()
        setSaved(name.trim())
      }}
    >
      <Input
        label="Liste adı"
        name="name"
        required
        fieldWidth="medium"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Stack variant="actions">
        <Button type="submit" variant="primary" disabled={!name.trim() || name.trim() === saved}>
          Kaydet
        </Button>
        <Button onClick={() => setName(saved)} disabled={name === saved}>
          Geri al
        </Button>
      </Stack>
      <InfoGrid items={[['Kayıtlı ad', <output>{saved || 'Henüz kayıt yok.'}</output>]]} />
    </Form>
  )
}
