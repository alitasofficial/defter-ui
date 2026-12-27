import { Breadcrumbs } from '../../components'

export default function Example() {
  return <Breadcrumbs items={[{ label: 'Raporlar', href: '/#reports' }, { label: 'Bilanço' }]} />
}
