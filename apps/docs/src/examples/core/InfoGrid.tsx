import { useState } from 'react'
import { Checkbox, InfoGrid, Stack } from '@defter/ui'

export default function Example() {
  const [detail, setDetail] = useState(false)

  return (
    <Stack>
      <Checkbox
        label="Teknik bilgileri göster"
        checked={detail}
        onChange={(e) => setDetail(e.target.checked)}
      />
      <InfoGrid
        items={[
          ['Dosya', 'Eskizler.pdf'],
          ['Sayfa sayısı', 8],
          ['Boyut', detail ? '640 KB' : null],
          ['Ek sayısı', detail ? 0 : null],
        ]}
      />
    </Stack>
  )
}
