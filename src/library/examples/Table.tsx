import { Table } from '../../components'

export default function Example() {
  return (
    <Table
      label="Stoklar"
      headers={['Ürün', 'Birim', 'Miktar']}
      numeric={[2]}
      rows={[
        ['Çam kereste', 'm³', '8,50'],
        ['Ladin lata', 'm³', '5,40'],
      ]}
      totals={['Toplam', 'm³', '13,90']}
    />
  )
}
