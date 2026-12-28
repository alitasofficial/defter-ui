import { Sidebar } from '../../components'

export default function Example() {
  return (
    <Sidebar
      label="Örnek yan menü"
      activeHref="/#receipts"
      items={[{ href: '/#summary-view', label: 'Özet', icon: 'house' }]}
      groups={[
        {
          title: 'Finans',
          items: [
            { href: '/#receipts', label: 'Tahsilatlar', icon: 'arrow-down-to-line', count: 54 },
            { href: '/#papers', label: 'Çek ve Senetler', icon: 'receipt-text', count: 11 },
          ],
        },
        {
          title: 'Satış',
          items: [{ href: '/#sales-invoices', label: 'Satış Faturaları', icon: 'file-text', count: 48 }],
        },
      ]}
    />
  )
}
