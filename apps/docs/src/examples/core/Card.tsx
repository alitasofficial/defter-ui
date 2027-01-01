import { useState } from 'react'
import { Badge, Button, Card } from '@defter/ui'

export default function Example() {
  const [pinned, setPinned] = useState(false)

  return (
    <Card
      title="Toplantı notları"
      extra={<Badge tone={pinned ? 'info' : 'neutral'}>{pinned ? 'Sabit' : 'Normal'}</Badge>}
      footer={
        <Button icon="bookmark" aria-pressed={pinned} onClick={() => setPinned(!pinned)}>
          Üste sabitle
        </Button>
      }
    >
      Taslakları salı günü birlikte gözden geçirelim.
    </Card>
  )
}
