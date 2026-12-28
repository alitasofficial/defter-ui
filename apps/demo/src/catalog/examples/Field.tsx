import { Button, Field, Input, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [ref, setRef] = useState('SF-148')
  return (
    <Field id="reference" label="Referans" hint="Belge numarasını elle değiştirebilirsiniz.">
      <Stack variant="fields">
        <Input id="reference" value={ref} onChange={(e) => setRef(e.target.value)} />
        <Button icon="rotate-ccw" aria-label="İlk değere dön" onClick={() => setRef('SF-148')} />
      </Stack>
    </Field>
  )
}
