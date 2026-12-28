import { Button, DataTable, Stack } from '@defter/ui'
import { useState } from 'react'

const items = [
  { code: 'ST-12', name: 'Koli', count: 48 },
  { code: 'ST-27', name: 'Palet', count: 0 },
]
const columns = [
  { key: 'code', label: 'Kod' },
  { key: 'name', label: 'Ürün' },
  { key: 'count', label: 'Stok' },
] as const

export default function Example() {
  // Düzeni saklarken sütun indisleri yerine sabit anahtarları kullanın.
  const [hidden, setHidden] = useState<string[]>([])
  const [order, setOrder] = useState<string[]>([])
  return (
    <Stack>
      <Stack variant="actions">
        <Button onClick={() => setHidden(['code'])}>Kodu gizle</Button>
        <Button onClick={() => setHidden([])}>Tüm sütunları göster</Button>
      </Stack>
      <DataTable<(typeof items)[number]>
        label="Depodaki ürünler"
        rows={items}
        rowKey={(item) => item.code}
        columns={columns.map(({ key, label }) => ({
          label,
          get: (item) => item[key],
          numeric: key === 'count',
        }))}
        hiddenColumns={columns.flatMap(({ key }, index) => (hidden.includes(key) ? [index] : []))}
        columnOrder={order.map((key) => columns.findIndex((column) => column.key === key))}
        onColumnLayoutChange={(layout) => {
          setHidden(layout.hidden.map((index) => columns[index].key))
          setOrder(layout.order.map((index) => columns[index].key))
        }}
      />
    </Stack>
  )
}
