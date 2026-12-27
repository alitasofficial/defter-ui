import { DataTable, Badge, type Column } from '../../components'

export default function Example() {
  const rows = [
    { id: 'SF-148', party: 'Taşpınar Agrega ve Tuğla', amount: 40058.4, paid: false },
    { id: 'SF-147', party: 'Yelkovan Bağlantı Elemanları', amount: 29184, paid: true },
    { id: 'SF-146', party: 'Buzçam Orman Ürünleri', amount: 18422.4, paid: false },
    { id: 'SF-145', party: 'Duruocak Tadilat', amount: 27728.88, paid: true },
    { id: 'SF-144', party: 'Sarıardıç Ahşap Yapılar', amount: 61275.6, paid: false },
    { id: 'SF-143', party: 'Yeşilyamaç Peyzaj Atölyesi', amount: 48503.86, paid: true },
  ]
  const money = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' ₺'
  const columns: Column<(typeof rows)[number]>[] = [
    { label: 'Referans', get: (r) => r.id },
    { label: 'Cari', get: (r) => r.party },
    {
      label: 'Tutar',
      get: (r) => r.amount,
      numeric: true,
      render: (r) => money(r.amount),
      summary: (list) => money(list.reduce((sum, r) => sum + r.amount, 0)),
    },
    {
      label: 'Durum',
      get: (r) => (r.paid ? 'Kapandı' : 'Açık'),
      render: (r) => (r.paid ? <Badge tone="success">Kapandı</Badge> : <Badge>Açık</Badge>),
    },
  ]
  return (
    <DataTable
      label="Örnek faturalar"
      rows={rows}
      columns={columns}
      rowKey={(r) => r.id}
      pageSize={3}
      filters={[
        {
          key: 'status',
          label: 'Durum',
          options: [['', 'Tümü'], 'Açık', 'Kapandı'],
          match: (r, value) => r.paid === (value === 'Kapandı'),
        },
      ]}
    />
  )
}
