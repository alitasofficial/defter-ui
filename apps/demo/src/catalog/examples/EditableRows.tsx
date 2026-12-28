import { EditableRows, Input, QuantityInput, Stack } from '@defter/ui'
import { useRef, useState } from 'react'

export default function Example() {
  const nextId = useRef(3)
  const [rows, setRows] = useState([
    { id: 1, item: 'Palet', quantity: '12' },
    { id: 2, item: 'Kasa', quantity: '4' },
  ])
  return (
    <Stack>
      <EditableRows
        label="Sevkiyat"
        rows={rows}
        rowKey={(row) => row.id}
        createRow={() => ({ id: nextId.current++, item: '', quantity: '1' })}
        onChange={setRows}
        renderRow={(row, { index, update }) => (
          <>
            <Input
              label={`Ürün ${index + 1}`}
              value={row.item}
              onChange={(event) => update({ ...row, item: event.target.value })}
            />
            <QuantityInput
              label={`Miktar ${index + 1}`}
              precision={0}
              min={1}
              value={row.quantity}
              onChange={(quantity) => update({ ...row, quantity })}
            />
          </>
        )}
      />
      <p className="muted">Ctrl + Enter ile satır ekleyin. Alt + ↑ / ↓ ile satırlar arasında geçin.</p>
    </Stack>
  )
}
