import { Button, DataTable, Stack } from '@defter/ui'
import { useState } from 'react'

const initial = [
  { id: 'KA-1', name: 'Merkez kasa', amount: 18500 },
  { id: 'KA-2', name: 'Mağaza kasası', amount: 12400 },
  { id: 'KA-3', name: 'Depo kasası', amount: 2750 },
]

export default function Example() {
  const [accounts, setAccounts] = useState(initial)
  const money = (amount: number) =>
    amount.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })
  return (
    <DataTable
      selectable
      rows={accounts}
      label="Örnek kasalar"
      rowKey={(row) => row.id}
      columns={[
        { label: 'Kod', get: (r) => r.id },
        { label: 'Kasa', get: (r) => r.name },
        {
          label: 'Bakiye',
          get: (r) => r.amount,
          numeric: true,
          render: (r) => money(r.amount),
          summary: (rows) => money(rows.reduce((sum, r) => sum + r.amount, 0)),
        },
      ]}
      header={({ selected, exportCsv }) => (
        <Stack variant="between" className="mb full">
          <strong>Seçili toplam · {money(selected.reduce((sum, r) => sum + r.amount, 0))}</strong>
          <Stack variant="actions">
            <Button size="small" icon="rotate-ccw" onClick={() => setAccounts(initial)}>
              Geri yükle
            </Button>
            <Button size="small" icon="download" onClick={exportCsv} disabled={!accounts.length}>
              CSV
            </Button>
          </Stack>
        </Stack>
      )}
      onRemove={(selected) => setAccounts(accounts.filter((row) => !selected.includes(row)))}
      emptyAction={<Button onClick={() => setAccounts(initial)}>Listeyi getir</Button>}
    />
  )
}
