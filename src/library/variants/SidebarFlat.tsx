import { Sidebar } from '../../components'

export default function Example() {
  return (
    <Sidebar
      label="Örnek yan menü"
      activeHref="/#summary-view"
      items={[
        { href: '/#summary-view', label: 'Özet', icon: 'house' },
        { href: '/#cariler', label: 'Cariler', icon: 'users', count: 19 },
        { href: '/#sales-invoices', label: 'Satış Faturaları', icon: 'file-text', count: 0 },
        { href: '/#reports', label: 'Raporlar', icon: 'chart-column' },
        { href: '/#tabs-form', label: 'Modüller', icon: 'sliders-horizontal' },
      ]}
      footer={{ label: 'Yerel demo' }}
    />
  )
}
