import { Button, Drawer, Form, Select, Stack } from '@defter/ui'
import { useId, useState } from 'react'

export default function Example({ narrow }: { narrow?: boolean }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState('Tüm faturalar')
  const [status, setStatus] = useState('Tüm durumlar')

  return (
    <Stack variant="actions">
      <Button icon="sliders-horizontal" onClick={() => setOpen(true)}>
        Filtreleri aç
      </Button>
      <output>
        {type} · {status}
      </output>
      <Drawer
        open={open}
        side={narrow ? 'bottom' : 'right'}
        title="Fatura filtreleri"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Vazgeç</Button>
            <Button variant="primary" form={id} type="submit">
              Uygula
            </Button>
          </>
        }
      >
        <Form
          id={id}
          layout="vertical"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            setType(String(data.get('type')))
            setStatus(String(data.get('status')))
            setOpen(false)
          }}
        >
          <Select
            label="Fatura türü"
            name="type"
            defaultValue={type}
            options={['Tüm faturalar', 'Satış', 'Alış']}
          />
          <Select
            label="Ödeme durumu"
            name="status"
            defaultValue={status}
            options={['Tüm durumlar', 'Açık', 'Ödendi']}
          />
        </Form>
      </Drawer>
    </Stack>
  )
}
