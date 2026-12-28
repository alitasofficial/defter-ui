import { useState } from 'react'
import { Dropdown } from '../../components'

export default function Example() {
  const [filter, setFilter] = useState('Tüm faturalar')
  return (
    <Dropdown
      label={filter}
      icon="list-filter"
      align="left"
      items={['Tüm faturalar', 'Açık faturalar', 'Kapalı faturalar'].map((label) => ({
        label,
        icon: filter === label ? 'check' : 'file-text',
        action: () => setFilter(label),
      }))}
    />
  )
}
