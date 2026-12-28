import { Dropdown, type MenuItem } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [filter, setFilter] = useState('Tüm faturalar')
  return (
    <Dropdown
      label={filter}
      icon="list-filter"
      align="left"
      items={[
        ...['Tüm faturalar', 'Açık faturalar', 'Kapalı faturalar'].map<MenuItem>((label) => ({
          label,
          icon: filter === label ? 'check' : 'file-text',
          action: () => setFilter(label),
        })),
        { label: 'Arşiv', href: '/archive', disabled: true },
      ]}
    />
  )
}
