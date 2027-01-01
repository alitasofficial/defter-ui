import { useRef, useState } from 'react'
import { EditableRows, Input, MoneyInput, Stack } from '@defter/ui'
import { parseDecimalDraft } from '@defter/ui/utils'

export default function Paste() {
  const id = useRef(1)
  const [rows, setRows] = useState([{ id: 1, code: 'A-1', amount: '250,00' }])
  return (
    <EditableRows
      label="Kalemler"
      rows={rows}
      onChange={setRows}
      rowKey={(row) => row.id}
      createRow={() => ({ id: ++id.current, code: '', amount: '' })}
      enterNavigation
      columns={[
        { key: 'code', paste: (row, code) => ({ ...row, code }) },
        {
          key: 'amount',
          paste: (row, amount) => ({ ...row, amount }),
          error: (row) =>
            parseDecimalDraft(row.amount, { precision: 2 }).status === 'valid'
              ? undefined
              : 'Tutarı kontrol edin.',
        },
      ]}
      renderRow={(row, { cell, update, index }) => (
        <Stack variant="fields">
          <Input
            {...cell('code')}
            label={'Kod ' + (index + 1)}
            value={row.code}
            onChange={(e) => update({ ...row, code: e.currentTarget.value })}
          />
          <MoneyInput
            {...cell('amount')}
            label={'Tutar ' + (index + 1)}
            value={row.amount}
            onChange={(amount) => update({ ...row, amount })}
          />
        </Stack>
      )}
    />
  )
}
