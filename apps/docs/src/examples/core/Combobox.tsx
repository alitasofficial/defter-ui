import { useState } from 'react'
import { Combobox, Stack } from '@defter/ui'

export default function Example() {
  const [city, setCity] = useState('')

  return (
    <Stack>
      <Combobox
        label="Şehir"
        fieldWidth="medium"
        options={[
          ['06', 'Ankara'],
          ['16', 'Bursa'],
          ['34', 'İstanbul'],
          ['35', 'İzmir'],
        ]}
        value={city}
        onChange={setCity}
      />
      <output>{city ? 'Plaka kodu: ' + city : 'Şehir seçilmedi.'}</output>
    </Stack>
  )
}
