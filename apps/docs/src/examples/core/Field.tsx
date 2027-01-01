import { useState } from 'react'
import { Field, Input } from '@defter/ui'

export default function Example() {
  const [code, setCode] = useState('P12')
  const error = /^\p{Lu}[0-9]{2}$/u.test(code) ? undefined : 'Bir büyük harf ve iki rakam girin.'

  return (
    <Field label="Klasör kodu" hint="Örnek: P12" error={error} required fieldWidth="small">
      <Input name="code" value={code} onChange={(e) => setCode(e.target.value)} />
    </Field>
  )
}
