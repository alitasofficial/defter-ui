import { Button, InfoGrid, Skeleton, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [loading, setLoading] = useState(true)
  return (
    <Stack>
      {loading ? (
        <Skeleton label="Stok bilgileri yükleniyor" lines={2} />
      ) : (
        <InfoGrid
          items={[
            ['Ürün', 'Euro palet'],
            ['Stok', '120 adet'],
          ]}
        />
      )}
      <Stack variant="actions">
        <Button onClick={() => setLoading(!loading)}>
          {loading ? 'Stok bilgilerini göster' : 'Yer tutucuyu göster'}
        </Button>
      </Stack>
    </Stack>
  )
}
