import { useState } from 'react'
import { Card, Badge, Button } from '../../components'

export default function Example() {
  const [details, setDetails] = useState(false)
  return (
    <Card
      title="Ufuk Bankası"
      extra={<Badge tone="success">Aktif</Badge>}
      footer={
        <Button size="small" onClick={() => setDetails(!details)}>
          {details ? 'Gizle' : 'Hesap ayrıntıları'}
        </Button>
      }
    >
      <div className="between">
        <span>Güncel bakiye</span>
        <strong>258.400,00 ₺</strong>
      </div>
      {details && <p className="hint">BN-001 · Ticari hesap</p>}
    </Card>
  )
}
