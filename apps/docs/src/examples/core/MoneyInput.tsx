import { useState } from 'react'
import { AmountText, MoneyInput, Stack, useDefter, type DecimalDraft } from '@defter/ui'
import { formatDecimal } from '@defter/ui/utils'

export default function Example() {
  const { locale } = useDefter()
  const [drafts, setDrafts] = useState<Record<string, DecimalDraft>>({})
  const draft = drafts[locale]

  return (
    <Stack>
      <MoneyInput
        label="Tutar"
        currency="TRY"
        precision={2}
        hint={'Örnek: ' + formatDecimal('1234.50', { locale })}
        fieldWidth="small"
        value={draft?.text ?? ''}
        onDecimalChange={(next) => setDrafts((prev) => ({ ...prev, [locale]: next }))}
      />
      <output>
        {draft?.status === 'valid' ? (
          <AmountText value={draft.normalized} currency="TRY" />
        ) : !draft || draft.status === 'empty' ? (
          'Tutar girilmedi.'
        ) : (
          'Geçerli bir tutar bekleniyor.'
        )}
      </output>
    </Stack>
  )
}
