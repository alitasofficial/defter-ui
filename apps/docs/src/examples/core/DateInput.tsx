import { useState } from 'react'
import { DateInput, Stack, useDefter } from '@defter/ui'

export default function Example() {
  const { locale } = useDefter()
  const [drafts, setDrafts] = useState<Record<string, { text: string; date: string | null }>>({})
  const { text, date } = drafts[locale] ?? { text: '', date: null }

  return (
    <Stack>
      <DateInput
        label="Toplantı tarihi"
        hint="Kısa tarih veya 2027-05-15 gibi bir ISO tarihi yazın."
        fieldWidth="medium"
        value={text}
        onChange={(text, date) => setDrafts((prev) => ({ ...prev, [locale]: { text, date } }))}
      />
      <output>
        {date ? 'ISO tarihi: ' + date : text ? 'Geçerli bir tarih bekleniyor.' : 'Tarih seçilmedi.'}
      </output>
    </Stack>
  )
}
