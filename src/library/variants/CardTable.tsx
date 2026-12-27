import { Card, Table, LinkButton } from '../../components'

export default function Example() {
  return (
    <Card
      title="Son işlemler"
      padded={false}
      extra={
        <LinkButton size="small" href="/#transactions">
          Tümü
        </LinkButton>
      }
    >
      <Table
        label="Son işlemler"
        numeric={[2]}
        headers={['İşlem', 'Belge', 'Tutar']}
        rows={[
          ['Tahsilat', 'TH-012', '4.250,00 ₺'],
          ['Ödeme', 'ÖD-003', '−1.500,00 ₺'],
        ]}
        totals={['Net hareket', '', '2.750,00 ₺']}
      />
    </Card>
  )
}
