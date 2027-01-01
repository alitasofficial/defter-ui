import { useState } from 'react'
import { CopyButton, Input, Stack } from '@defter/ui'

export default function Example() {
  const [code, setCode] = useState('DOS-104')

  return (
    <Stack variant="actions">
      <Input
        label="Dosya kodu"
        fieldWidth="small"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      <CopyButton label="Kodu kopyala" text={code} disabled={!code.trim()} />
    </Stack>
  )
}
