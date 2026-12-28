import { AutoGrowTextarea } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [description, setDescription] = useState('10×15×400 cm · 75 adet · 4,500 m³')
  return (
    <AutoGrowTextarea
      label="Satır açıklaması"
      value={description}
      onChange={(event) => setDescription(event.target.value)}
      hint="Enter ile yeni satır ekleyin. Metni sildiğinizde alan yeniden küçülür."
    />
  )
}
