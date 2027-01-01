import { useState } from 'react'
import { Checkbox, Stack } from '@defter/ui'

const files = ['Plan', 'Çizim', 'Özet']

export default function Example() {
  const [selected, setSelected] = useState(['Plan'])
  const all = selected.length === files.length

  return (
    <Stack role="group" aria-label="Dosyalar">
      <Checkbox
        label="Tümünü seç"
        checked={all}
        indeterminate={selected.length > 0 && !all}
        onChange={(e) => setSelected(e.target.checked ? files : [])}
      />
      {files.map((file) => (
        <Checkbox
          key={file}
          label={file}
          checked={selected.includes(file)}
          onChange={(e) =>
            setSelected(
              e.target.checked ? [...selected, file] : selected.filter((item) => item !== file),
            )
          }
        />
      ))}
      <output>Seçili dosya: {selected.length}</output>
    </Stack>
  )
}
