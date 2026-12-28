import { Sidebar } from '@defter/ui'

export default function Example() {
  return (
    <Sidebar
      label="Örnek yan menü"
      activeHref="/"
      items={[
        { href: '/', label: 'Özet', icon: 'house' },
        { href: '/cariler', label: 'Cariler', icon: 'users', count: 19 },
        { href: '/sales-invoices', label: 'Satış Faturaları', icon: 'file-text', count: 0 },
        { href: '/reports', label: 'Raporlar', icon: 'chart-column' },
        { href: '/modules', label: 'Modüller', icon: 'sliders-horizontal' },
      ]}
      footer={{ label: 'Yerel demo' }}
    />
  )
}
