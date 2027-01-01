import { useState } from 'react'
import { Button, FormDialog, InfoGrid, Input, Stack } from '@defter/ui'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Taslaklar')
  const [draft, setDraft] = useState(name)

  return (
    <Stack variant="actions">
      <Button icon="pencil" onClick={() => setOpen(true)}>
        Adı düzenle
      </Button>
      <InfoGrid items={[['Klasör', <output>{name}</output>]]} />
      <FormDialog
        open={open}
        title="Klasör adını düzenle"
        cancelLabel="İptal"
        submitLabel="Güncelle"
        onClose={() => setOpen(false)}
        onSubmit={() => {
          if (!draft.trim()) return
          setName(draft.trim())
          setOpen(false)
        }}
      >
        <Input
          label="Klasör adı"
          required
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          error={!draft.trim() ? 'Bir ad girin.' : undefined}
          hint="İptal ederseniz taslak korunur."
        />
      </FormDialog>
    </Stack>
  )
}
