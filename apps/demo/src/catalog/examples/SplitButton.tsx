import { SplitButton, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [status, setStatus] = useState('Düzenleniyor')
  return (
    <Stack variant="actions">
      <SplitButton
        label="Teklifi kaydet"
        icon="check"
        onClick={() => setStatus('Kaydedildi')}
        menuLabel="Diğer teklif işlemleri"
        items={[
          { label: 'Taslak olarak kaydet', action: () => setStatus('Taslak') },
          { label: 'Onaya gönder', action: () => setStatus('Onay bekliyor') },
        ]}
      />
      <output>Teklif · {status}</output>
    </Stack>
  )
}
