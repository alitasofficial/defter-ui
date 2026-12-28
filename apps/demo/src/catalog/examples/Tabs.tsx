import { Tabs } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [tab, setTab] = useState('transactions')
  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        label="Cari görünümü"
        items={[
          { value: 'transactions', label: 'Hareketler' },
          { value: 'info', label: 'Bilgiler' },
        ]}
      />
      <p className="hint">
        {tab === 'transactions' ? '12 hareket · 3 açık fatura' : 'CR-001 · Gökavlu Yapı'}
      </p>
    </div>
  )
}
