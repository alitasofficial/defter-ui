import { useState } from 'react'
import { Combobox } from '../../components'

export default function Example() {
  const [party, setParty] = useState('')
  return (
    <Combobox
      label="Cari"
      placeholder="Cari adı veya kodu…"
      value={party}
      onChange={setParty}
      options={[
        ['cr1', 'CR-001 · Gökavlu Yapı'],
        ['cr2', 'CR-002 · Koruçatı İnşaat'],
        ['cr3', 'CR-003 · Narçizgi Seramik'],
      ]}
    />
  )
}
