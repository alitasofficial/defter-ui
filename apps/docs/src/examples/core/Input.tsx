import { useState } from 'react'
import { InfoGrid, Input, Stack } from '@defter/ui'

export default function Example() {
  const [title, setTitle] = useState('Çalışma planı')

  return (
    <Stack>
      <Input
        label="Belge adı"
        fieldWidth="medium"
        maxLength={50}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <InfoGrid items={[['Önizleme', <output>{title.trim() || 'Adsız belge'}</output>]]} />
    </Stack>
  )
}
