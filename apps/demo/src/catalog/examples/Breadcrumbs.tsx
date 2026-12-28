import { Breadcrumbs } from '@defter/ui'

export default function Example() {
  return <Breadcrumbs items={[{ label: 'Raporlar', href: '/reports' }, { label: 'Bilanço' }]} />
}
