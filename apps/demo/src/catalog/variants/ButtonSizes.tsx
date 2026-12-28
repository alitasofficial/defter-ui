import { Button, Stack, type ButtonProps } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [size, setSize] = useState<ButtonProps['size']>('default')
  return (
    <Stack variant="vertical">
      <Stack variant="actions">
        {(['small', 'default', 'large'] as const).map((value, i) => (
          <Button
            key={value}
            size={value}
            variant={size === value ? 'primary' : 'default'}
            aria-pressed={size === value}
            onClick={() => setSize(value)}
          >
            {['Küçük', 'Normal', 'Büyük'][i]}
          </Button>
        ))}
      </Stack>
      <Stack variant="actions">
        <Button icon="plus" variant="ghost" size={size} onClick={() => setSize('default')}>
          Varsayılan boyuta dön
        </Button>
      </Stack>
    </Stack>
  )
}
