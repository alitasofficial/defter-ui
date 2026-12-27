import { useState } from 'react'
import { Dropdown } from '../../components'

export default function Example() {
  const [mode, setMode] = useState('Klasik')
  return (
    <Dropdown
      label={mode}
      icon="monitor"
      align="left"
      items={['Klasik', 'Kompakt', 'Ferah'].map((label) => ({
        label,
        icon: mode === label ? 'check' : 'monitor',
        action: () => setMode(label),
      }))}
    />
  )
}
