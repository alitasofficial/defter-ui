import { useState } from 'react'
import { FilterBar, Select, Stack } from '@defter/ui'

const files = ['Notlar.txt', 'Özet.pdf', 'Plan.pdf', 'Gündem.txt']

export default function Example() {
  const [draft, setDraft] = useState('')
  const [applied, setApplied] = useState('')
  const visible = files.filter((file) => file.endsWith(applied))

  return (
    <Stack>
      <FilterBar
        label="Dosya süzgeci"
        onApply={() => setApplied(draft)}
        onReset={() => {
          setDraft('')
          setApplied('')
        }}
      >
        <Select
          label="Biçim"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          options={[
            ['', 'Tümü'],
            ['.txt', 'Metin'],
            ['.pdf', 'PDF'],
          ]}
        />
      </FilterBar>
      <output>{visible.join(' · ')}</output>
    </Stack>
  )
}
