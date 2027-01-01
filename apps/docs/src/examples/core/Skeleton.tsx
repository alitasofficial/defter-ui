import { useState } from 'react'
import { Checkbox, InfoGrid, Skeleton, Stack } from '@defter/ui'

export default function Example() {
  const [loading, setLoading] = useState(true)

  return (
    <Stack>
      <Checkbox
        label="Yükleme durumunu göster"
        checked={loading}
        onChange={(e) => setLoading(e.target.checked)}
      />
      {loading ? (
        <Skeleton label="Dosya bilgileri yükleniyor" lines={2} />
      ) : (
        <InfoGrid
          items={[
            ['Ad', 'Notlar.txt'],
            ['Boyut', '2 KB'],
          ]}
        />
      )}
    </Stack>
  )
}
