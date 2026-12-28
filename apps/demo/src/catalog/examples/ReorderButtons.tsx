import { ReorderButtons, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [items, setItems] = useState(['Finans', 'Cari hesaplar', 'Satış'])
  return (
    <Stack>
      {items.map((name, index) => (
        <Stack key={name} variant="between">
          <span>{name}</span>
          <Stack variant="actions">
            <ReorderButtons
              name={name}
              index={index}
              length={items.length}
              onMove={(target) => {
                const next = [...items]
                next[index] = items[target]
                next[target] = name
                setItems(next)
              }}
            />
          </Stack>
        </Stack>
      ))}
    </Stack>
  )
}
