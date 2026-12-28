import { Combobox, Grid, Input, Stack } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [party, setParty] = useState('')
  return (
    <Stack>
      <Grid variant="wrap">
        <Input label="Tarih" type="date" fieldWidth="small" defaultValue="2027-01-15" />
        <Input label="Referans" fieldWidth="small" defaultValue="SF-2027-001" />
      </Grid>
      <Combobox
        label="Cari (Müşteri)"
        fieldWidth="medium"
        placeholder="Cari adı veya kodu…"
        value={party}
        onChange={setParty}
        options={[
          ['CR-001', 'CR-001 · Atlas Yapı'],
          ['CR-002', 'CR-002 · Kuzey Mobilya'],
        ]}
      />
      <Input label="Açıklama" placeholder="Genişlik verilmezse kalan alanı kullanır" />
    </Stack>
  )
}
