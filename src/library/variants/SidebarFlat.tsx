import { Sidebar } from '../../components'

export default function Example() {
  return (
    <Sidebar
      label="Örnek yan menü"
      activeHref="/#summary-view"
      items={[
        { href: '/#summary-view', label: 'Özet', icon: 'house' },
        { href: '/#cariler', label: 'Cariler', icon: 'users', count: 19 },
        { href: '/#sales-orders', label: 'Satış Siparişleri', icon: 'clipboard-list', count: 0 },
        { href: '/#reports', label: 'Raporlar', icon: 'chart-column' },
      ]}
      tools={{
        title: 'Örnek menü araçları',
        items: [{ href: '/#tabs-form', label: 'Modüller', icon: 'sliders-horizontal' }],
      }}
      footer={{ label: 'Yerel demo' }}
    />
  )
}
