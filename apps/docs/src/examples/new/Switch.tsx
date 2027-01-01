import { useState } from 'react'
import { Switch } from '@defter/ui'
export default function Example() {
  const [enabled, setEnabled] = useState(true)
  return (
    <Switch
      label="Hareket bildirimleri"
      checked={enabled}
      onChange={(event) => setEnabled(event.currentTarget.checked)}
      hint={enabled ? 'Değişiklikleri anında bildir.' : 'Bildirimler kapalı.'}
    />
  )
}
