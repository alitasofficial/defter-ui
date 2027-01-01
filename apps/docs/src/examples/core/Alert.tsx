import { useState } from 'react'
import { Alert, Checkbox, Stack } from '@defter/ui'

export default function Example() {
  const [shared, setShared] = useState(false)

  return (
    <Stack>
      <Checkbox
        label="Bağlantıyla erişime izin ver"
        checked={shared}
        onChange={(e) => setShared(e.target.checked)}
      />
      <Alert tone={shared ? 'warning' : 'info'}>
        {shared ? 'Bağlantıyı alan herkes dosyayı görebilir.' : 'Dosyayı yalnız siz görebilirsiniz.'}
      </Alert>
    </Stack>
  )
}
