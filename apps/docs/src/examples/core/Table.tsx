import { useState } from 'react'
import { Checkbox, Stack, Table } from '@defter/ui'

const folders = [
  { name: 'Belgeler', count: 12 },
  { name: 'Taslaklar', count: 0 },
  { name: 'Görseller', count: 8 },
]

export default function Example() {
  const [hideEmpty, setHideEmpty] = useState(false)
  const visible = folders.filter((folder) => !hideEmpty || folder.count > 0)

  return (
    <Stack>
      <Checkbox
        label="Boş klasörleri gizle"
        checked={hideEmpty}
        onChange={(e) => setHideEmpty(e.target.checked)}
      />
      <Table
        label="Klasörlerdeki dosya sayıları"
        headers={['Klasör', 'Dosya sayısı']}
        rows={visible.map((folder) => [folder.name, folder.count])}
        numeric={[1]}
        totals={['Toplam', visible.reduce((sum, folder) => sum + folder.count, 0)]}
      />
    </Stack>
  )
}
