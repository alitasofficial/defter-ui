import { useState } from 'react'
import { Button, DataTable } from '../../components'

type Contact = { code: string; name: string }
export default function Example() {
  const [rows, setRows] = useState<Contact[]>([])
  return (
    <DataTable
      label="Cari listesi"
      rows={rows}
      rowKey={(row) => row.code}
      columns={[
        { label: 'Kod', get: (r) => r.code },
        { label: 'Unvan', get: (r) => r.name },
      ]}
      emptyAction={
        <Button
          variant="primary"
          icon="plus"
          onClick={() => setRows([{ code: 'CR-001', name: 'Gökavlu Yapı' }])}
        >
          Örnek cari ekle
        </Button>
      }
      onRemove={() => setRows([])}
    />
  )
}
