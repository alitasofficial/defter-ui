import { Button, Toast } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [show, setShow] = useState(false)
  return (
    <>
      <Button onClick={() => setShow(true)}>Bildirim göster</Button>
      {show && (
        <Toast onClose={() => setShow(false)} duration={3500}>
          Değişiklikler kaydedildi.
        </Toast>
      )}
    </>
  )
}
