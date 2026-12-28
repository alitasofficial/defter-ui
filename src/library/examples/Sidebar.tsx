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
            { href: '/#payments', label: 'Ödemeler', icon: 'arrow-up-from-line', count: 33 },
          ],
        },
        {
          title: 'Satış',
          items: [
            { href: '/#sales-quotes', label: 'Satış Teklifleri', icon: 'file-pen-line', count: 28 },
            { href: '/#sales-invoices', label: 'Satış Faturaları', icon: 'file-text', count: 48 },
          ],
        },
      ]}
    />
  )
}
