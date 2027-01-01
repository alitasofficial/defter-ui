import { useState } from 'react'
import { SplitButton, Stack } from '@defter/ui'

export default function Example() {
  const [pages, setPages] = useState(0)

  return (
    <Stack variant="actions">
      <SplitButton
        label="Bir sayfa ekle"
        icon="plus"
        onClick={() => setPages((n) => n + 1)}
        menuLabel="Diğer sayfa seçenekleri"
        items={[
          { label: 'İki sayfa ekle', action: () => setPages((n) => n + 2) },
          { label: 'Beş sayfa ekle', action: () => setPages((n) => n + 5) },
        ]}
      />
      <output>Sayfa sayısı: {pages}</output>
    </Stack>
  )
}
