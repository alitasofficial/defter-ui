import { useState } from 'react'
import { DateInput, Stack } from '@defter/ui'

export default function Example() {
  const [text, setText] = useState('')
  const [date, setDate] = useState<string | null>(null)
  return (
    <Stack>
      <DateInput
        label="Vade tarihi"
        hint="Örneğin 28122026 yazıp alandan çıkın."
        value={text}
        onChange={(draft, iso) => {
          setText(draft)
          setDate(iso)
        }}
      />
      <output>{date && 'Kaydedilecek tarih: ' + date}</output>
    </Stack>
  )
}
