import { useState } from 'react'
import { DefterProvider, Stack, Table, type Mode } from '@defter/ui'
import { DisplayModeMenu } from '@defter/ui/shell'

export default function Example() {
  const [mode, setMode] = useState<Mode>('classic')

  return (
    <DefterProvider density={mode}>
      <Stack>
        <Stack variant="actions">
          <DisplayModeMenu mode={mode} setMode={setMode} />
        </Stack>
        <Table
          label="Klasörler"
          headers={['Ad', 'Dosya sayısı']}
          numeric={[1]}
          rows={[
            ['Görseller', 12],
            ['Notlar', 7],
            ['Planlar', 4],
          ]}
        />
      </Stack>
    </DefterProvider>
  )
}
