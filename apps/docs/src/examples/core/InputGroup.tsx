import { useState } from 'react'
import { InfoGrid, Input, InputGroup, Stack } from '@defter/ui'

export default function Example() {
  const [name, setName] = useState('notlar')
  const path = name.trim() ? 'arşiv/' + name + '.txt' : 'Dosya adı bekleniyor.'

  return (
    <Stack>
      <InputGroup prefix="arşiv/" suffix=".txt">
        <Input
          label="Dosya adı"
          fieldWidth="medium"
          hint="Yalnızca adı girin."
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </InputGroup>
      <InfoGrid items={[['Yol', <output>{path}</output>]]} />
    </Stack>
  )
}
