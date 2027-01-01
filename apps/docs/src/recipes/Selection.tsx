import { DataTable, AmountText } from '@defter/ui'

const rows = [
  { id: 'a', label: 'Banka', amount: 2340 },
  { id: 'b', label: 'Kasa', amount: 900 },
  { id: 'c', label: 'Kart', amount: 80 },
]
export default function Selection() {
  return (
    <DataTable
      label="Hareketler"
      selectable
      resizable
      pinnable
      rows={rows}
      rowKey={(row) => row.id}
      columns={[
        { id: 'account', label: 'Hesap', get: (row) => row.label },
        {
          id: 'amount',
          label: 'Tutar',
          numeric: true,
          get: (row) => row.amount,
          render: (row) => <AmountText value={row.amount} />,
        },
      ]}
      output={{ csv: { rows: 'selected', columns: ['account', 'amount'] } }}
      renderSummary={({ selected }) => (
        <span>
          Seçili toplam: <AmountText value={selected.reduce((sum, row) => sum + row.amount, 0)} />
        </span>
      )}
    />
  )
}
