import { useState } from 'react'
import { Checkbox } from '../../components'
const names = ['Tarih', 'Referans', 'Cari', 'Tutar']
export default function Example() {
  const [visible, setVisible] = useState(names.slice(0, 2))
  return (
    <div>
      <Checkbox
        label="Tüm sütunlar"
        checked={visible.length === names.length}
        indeterminate={visible.length > 0 && visible.length < names.length}
        onChange={(e) => setVisible(e.target.checked ? names : [])}
      />
      <div className="actions mt">
        {names.map((n) => (
          <Checkbox
            key={n}
            label={n}
            checked={visible.includes(n)}
            onChange={(e) =>
              setVisible(e.target.checked ? [...visible, n] : visible.filter((x) => x !== n))
            }
          />
        ))}
      </div>
    </div>
  )
}
