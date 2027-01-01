import { useState } from 'react'
import { PercentageInput, Stack, useDefter } from '@defter/ui'

export default function Example() {
  const { locale } = useDefter()
  const [drafts, setDrafts] = useState<Record<string, { text: string; percent: number | null }>>({})
  const { text, percent } = drafts[locale] ?? { text: '', percent: null }

  return (
    <Stack>
      <PercentageInput
        label="Tamamlanma oranı"
        hint="0 ile 100 arasında bir değer girin."
        fieldWidth="small"
        min={0}
        max={100}
        precision={2}
        value={text}
        onChange={(text, percent) => setDrafts((prev) => ({ ...prev, [locale]: { text, percent } }))}
      />
      <output>
        {percent === null
          ? 'Oran bekleniyor.'
          : 'Tamamlanan: ' +
            (percent / 100).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 2 })}
      </output>
    </Stack>
  )
}
