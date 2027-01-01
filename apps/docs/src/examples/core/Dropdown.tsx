import { useState } from 'react'
import { Dropdown, Stack } from '@defter/ui'

export default function Example() {
  const [ascending, setAscending] = useState(true)

  return (
    <Stack variant="actions">
      <Dropdown
        label="Ada göre sırala"
        align="left"
        items={[
          { label: 'A → Z', checked: ascending, action: () => setAscending(true) },
          { label: 'Z → A', checked: !ascending, action: () => setAscending(false) },
        ]}
      />
      <output>{ascending ? 'Arşiv · Belgeler · Çizimler' : 'Çizimler · Belgeler · Arşiv'}</output>
    </Stack>
  )
}
