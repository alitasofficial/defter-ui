import { useState } from 'react'
import { Button, Stack, Progress } from '@defter/ui'
export default function Example() {
  const [count, setCount] = useState(6)
  return (
    <Stack>
      <Progress label="Aktarılan satırlar" value={count} max={10} />
      <Stack variant="actions">
        <Button onClick={() => setCount(count === 10 ? 0 : count + 1)}>
          {count === 10 ? 'Sıfırla' : 'Bir satır ilerle'}
        </Button>
      </Stack>
    </Stack>
  )
}
