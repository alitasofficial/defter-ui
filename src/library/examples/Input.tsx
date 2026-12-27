import { useState } from 'react'
import { Input } from '../../components'

export default function Example() {
  const [email, setEmail] = useState('')
  return (
    <Input
      type="email"
      label="E-posta"
      placeholder="isim@example.com"
      value={email}
      required
      onChange={(e) => setEmail(e.target.value)}
      error={email && !email.includes('@') ? 'Geçerli bir e-posta adresi girin.' : ''}
    />
  )
}
