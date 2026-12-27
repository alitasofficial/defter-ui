import { useState } from 'react'
import { Button, type ButtonProps } from '../../components'

export default function Example() {
  const [size, setSize] = useState<ButtonProps['size']>('default')
  return (
    <div className="stack">
      <div className="actions">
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
      </div>
      <div className="actions">
        <Button icon="plus" variant="ghost" size={size} onClick={() => setSize('default')}>
          Varsayılan boyuta dön
        </Button>
      </div>
    </div>
  )
}
