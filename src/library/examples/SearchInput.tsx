import { useState } from 'react'
import { SearchInput } from '../../components'

export default function Example() {
  const [q, setQ] = useState('')
  const items = ['Banka', 'Kasa', 'Satışlar', 'Tahsilatlar']
  const matches = items.filter((item) =>
    item.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')),
  )
  return (
    <div>
      <SearchInput
        label="Rapor ara"
        placeholder="Rapor ara…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <p className="hint">{matches.join(' · ') || 'Sonuç bulunamadı'}</p>
    </div>
  )
}
