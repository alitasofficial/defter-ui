import { useState } from 'react'
import { Stack, Tabs } from '@defter/ui'

export default function Example() {
  const [tab, setTab] = useState('recent')

  return (
    <Stack>
      <Tabs
        label="Dosya görünümü"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'recent', label: 'Son açılanlar', icon: 'history', panel: 'Takvim · Plan · Notlar' },
          { value: 'pinned', label: 'Sabitlenenler', icon: 'bookmark', panel: 'Plan' },
          { value: 'shared', label: 'Paylaşılanlar', disabled: true },
        ]}
      />
    </Stack>
  )
}
