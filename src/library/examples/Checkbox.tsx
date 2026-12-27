import { useState } from 'react'
import { Checkbox } from '../../components'

export default function Example() {
  const [open, setOpen] = useState(true)
  return (
    <div>
      <Checkbox
        label="Yalnızca açık faturalar"
        checked={open}
        onChange={(e) => setOpen(e.target.checked)}
      />
      <Checkbox label="Dönem kilitli" disabled />
    </div>
  )
}
