import { useState } from 'react'
import { Button, PageHeader, Stack } from '@defter/ui'

export default function Example() {
  const [compact, setCompact] = useState(false)

  return (
    <Stack>
      <PageHeader
        title="Dosyalar"
        actions={
          <Button icon="list" aria-pressed={compact} onClick={() => setCompact(!compact)}>
            Yalnız adlar
          </Button>
        }
      />
      <output>{compact ? 'Rapor.pdf' : 'Rapor.pdf · 4 sayfa · 120 KB'}</output>
    </Stack>
  )
}
