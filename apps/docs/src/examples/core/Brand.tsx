import { useState } from 'react'
import { Checkbox, Stack } from '@defter/ui'
import { Brand } from '@defter/ui/shell'

const logo =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 3h4v18H3zM9 3h4v18H9zM14 4l4-1 4 17-4 1z"/></svg>',
  )

export default function Example() {
  const [short, setShort] = useState(false)

  return (
    <Stack>
      <Stack variant="actions">
        <Brand logo={logo} name={short ? 'Kitaplık' : 'Tasarım Kitaplığı'} />
      </Stack>
      <Checkbox label="Kısa adı göster" checked={short} onChange={(e) => setShort(e.target.checked)} />
    </Stack>
  )
}
