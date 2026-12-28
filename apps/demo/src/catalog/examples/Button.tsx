import { Button, Stack, Toast } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [message, setMessage] = useState('')
  return (
    <Stack variant="actions">
      <Button variant="primary" icon="check" onClick={() => setMessage('Örnek kaydedildi.')}>
        Kaydet
      </Button>
      <Button onClick={() => setMessage('İşlemden vazgeçildi.')}>Vazgeç</Button>
      <Button variant="danger" icon="trash-2" onClick={() => setMessage('Örnek silindi.')}>
        Sil
      </Button>
      <Button disabled>Pasif</Button>
      {message && (
        <Toast key={message} onClose={() => setMessage('')}>
          {message}
        </Toast>
      )}
    </Stack>
  )
}
