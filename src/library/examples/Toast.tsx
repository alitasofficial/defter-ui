import { useState } from 'react'
import { Toast, Button } from '../../components'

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
