import { useState } from 'react'
import { DecimalInput, Stack, useDefter } from '@defter/ui'

export default function Example() {
  const { locale } = useDefter()
  const [drafts, setDrafts] = useState<Record<string, { text: string; value: number | null }>>({})
  const { text, value } = drafts[locale] ?? { text: '', value: null }

  return (
    <Stack>
      <DecimalInput
        label="Ölçüm farkı"
        hint={'En çok üç ondalık basamak. Örnek: ' + (-2.125).toLocaleString(locale)}
        fieldWidth="small"
        precision={3}
        value={text}
        onChange={(text, value) => setDrafts((prev) => ({ ...prev, [locale]: { text, value } }))}
      />
      <output>
        {value !== null
          ? 'Sayısal değer: ' + value
          : text
            ? 'Geçerli bir sayı bekleniyor.'
            : 'Değer girilmedi.'}
      </output>
    </Stack>
  )
}
