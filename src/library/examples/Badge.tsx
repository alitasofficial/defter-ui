import { Badge } from '../../components'

export default function Example() {
  return (
    <div className="inline">
      <Badge>Açık</Badge>
      <Badge tone="success">Kapandı</Badge>
      <Badge tone="warning">Kısmi</Badge>
      <Badge tone="danger">Vadesi geçti</Badge>
      <Badge tone="neutral">Taslak</Badge>
      <Badge tone="purple">Ciro edildi</Badge>
    </div>
  )
}
