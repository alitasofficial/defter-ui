import { Button, FieldWithAction } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [code, setCode] = useState('ST-42')
  return (
    <FieldWithAction
      label="Stok kartı kodu"
      value={code}
      onChange={(event) => setCode(event.target.value)}
      hint="Kod, ST- ile başlamalıdır."
      error={code.startsWith('ST-') ? '' : 'Kodun başına ST- ekleyin.'}
      action={
        <Button icon="rotate-ccw" onClick={() => setCode('ST-42')} disabled={code === 'ST-42'}>
          Kodu geri al
        </Button>
      }
    />
  )
}
