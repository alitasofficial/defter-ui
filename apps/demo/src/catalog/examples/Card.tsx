import { Badge, Button, Card, Stack } from '@defter/ui'
import { useState } from 'react'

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
      <Stack variant="between">
        <span>Güncel bakiye</span>
        <strong>258.400,00 ₺</strong>
      </Stack>
      {details && <p className="hint">BN-001 · Ticari hesap</p>}
    </Card>
  )
}
