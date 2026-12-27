import { useState } from 'react'
import { Field, Input, Button } from '../../components'

export default function Example() {
  const [ref, setRef] = useState('SF-148')
  return (
    <Field id="reference" label="Referans" hint="Belge numarasını elle değiştirebilirsiniz.">
      <div className="input-row">
        <Input id="reference" value={ref} onChange={(e) => setRef(e.target.value)} />
        <Button icon="rotate-ccw" aria-label="İlk değere dön" onClick={() => setRef('SF-148')} />
      </div>
    </Field>
  )
}
