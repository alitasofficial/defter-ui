import { useState } from 'react'
import { Button, Stack } from '@defter/ui'

export default function Example() {
  const [count, setCount] = useState(0)

  return (
    <Stack variant="actions">
      <Button variant="primary" icon="plus" onClick={() => setCount((n) => n + 1)}>
        Bir ekle
      </Button>
      <Button disabled={count === 0} onClick={() => setCount(0)}>
        Sayacı sıfırla
      </Button>
      <output>Toplam: {count}</output>
    </Stack>
  )
}
