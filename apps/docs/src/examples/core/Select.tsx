import { useState } from 'react'
import { Select, Stack } from '@defter/ui'

export default function Example() {
  const [format, setFormat] = useState('pdf')

  return (
    <Stack>
      <Select
        label="Dosya biçimi"
        fieldWidth="small"
        options={[
          ['pdf', 'PDF belgesi'],
          ['txt', 'Düz metin'],
          ['csv', 'CSV tablosu'],
        ]}
        value={format}
        onChange={(e) => setFormat(e.target.value)}
      />
      <output>Dosya adı: notlar.{format}</output>
    </Stack>
  )
}
