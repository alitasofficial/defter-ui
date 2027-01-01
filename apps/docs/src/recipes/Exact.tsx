import { useState } from 'react'
import { MoneyInput, Stack, AmountText } from '@defter/ui'
import { parseDecimalDraft } from '@defter/ui/utils'

export default function Exact() {
  const [text, change] = useState('1.240,0750')
  const draft = parseDecimalDraft(text, { precision: 4 })
  return (
    <Stack>
      <MoneyInput
        label="Birim fiyat"
        usage="unitPrice"
        precision={4}
        currency="TRY"
        value={text}
        onDecimalChange={(draft) => change(draft.text)}
      />
      <output aria-live="polite">
        {draft.status === 'valid' ? (
          <AmountText value={draft.normalized} currency="TRY" />
        ) : draft.status === 'empty' ? (
          'Boş'
        ) : draft.status === 'incomplete' ? (
          'Giriş sürüyor'
        ) : (
          'Geçersiz giriş'
        )}
      </output>
    </Stack>
  )
}
