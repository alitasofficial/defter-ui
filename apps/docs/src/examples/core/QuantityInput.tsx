import { useState } from 'react'
import { QuantityInput, Stack, useDefter } from '@defter/ui'

export default function Example() {
  const { locale } = useDefter()
  const [drafts, setDrafts] = useState<Record<string, { text: string; weight: number | null }>>({})
  const { text, weight } = drafts[locale] ?? { text: '', weight: null }

  return (
    <Stack>
      <QuantityInput
        label="Ağırlık"
        unit="kg"
        min={0}
        precision={3}
        fieldWidth="small"
        hint={'Örnek: ' + (0.125).toLocaleString(locale)}
        value={text}
        onChange={(text, weight) => setDrafts((prev) => ({ ...prev, [locale]: { text, weight } }))}
      />
      <output>{weight === null ? 'Ağırlık bekleniyor.' : weight.toLocaleString(locale) + ' kg'}</output>
    </Stack>
  )
}
