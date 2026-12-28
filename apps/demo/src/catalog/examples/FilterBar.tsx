import { FilterBar, Select, Stack } from '@defter/ui'
import { useState } from 'react'

const orders = [
  { code: 'SP-101', status: 'Bekliyor' },
  { code: 'SP-102', status: 'Tamamlandı' },
  { code: 'SP-103', status: 'Bekliyor' },
]

export default function Example() {
  const [status, setStatus] = useState('')
  const visible = orders.filter((order) => !status || order.status === status)
  return (
    <Stack>
      <FilterBar
        label="Sipariş filtreleri"
        onApply={(event) => setStatus(String(new FormData(event.currentTarget).get('status')))}
        onReset={() => setStatus('')}
      >
        <Select
          label="Sipariş durumu"
          name="status"
          options={[['', 'Tümü'], 'Bekliyor', 'Tamamlandı']}
        />
      </FilterBar>
      <output>{visible.map((order) => order.code).join(' · ')}</output>
    </Stack>
  )
}
