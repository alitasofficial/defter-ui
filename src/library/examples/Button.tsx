import { useState } from 'react'
import { Button, Toast } from '../../components'

export default function Example() {
  const [message, setMessage] = useState('')
  return (
    <div className="actions">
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
    </div>
  )
}
