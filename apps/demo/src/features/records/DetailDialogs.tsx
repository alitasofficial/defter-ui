import { Button, Form, Input, Modal, Select, Textarea } from '@defter/ui'
import { useState } from 'react'
import DemoLink from '../../app/DemoLink'
import { useDemo } from '../../app/Demo'
import { invoices, single, pathFor } from '../../domain/navigation'
import { settingsOf, uid } from '../../domain/values'
import type { Row } from '../../domain/types'

type Props = { table: string; row: Row; close: () => void }
export function MailDialog({ table, row, close }: Props) {
  const { get, company, change, money, toast } = useDemo()
  const signature = settingsOf(company, 'email-settings').signature
  const subject = single(table) + ' · ' + (row.ref || row.name || '')
  const text = [
    company.name,
    subject,
    row.amount != null ? 'Toplam ' + money(row.amount) : '',
    row.description,
    signature,
  ]
    .filter(Boolean)
    .join('\n')
  return (
    <Modal
      open
      title="E-posta taslağı"
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button type="submit" form="mail-form" variant="primary">
            Taslağı kaydet
          </Button>
        </>
      }
    >
      <Form
        id="mail-form"
        layout="vertical"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const draft = {
            id: uid(),
            at: new Date().toISOString(),
            path: pathFor(table, row.id),
            to: String(data.get('to')),
            subject: String(data.get('subject')),
            body: String(data.get('body')),
          }
          change((c) => c.outbox.unshift(draft), 'E-posta taslağı kaydedildi', 'emails')
          close()
          toast('Taslak kaydedildi.')
        }}
      >
        <Input
          label="Alıcı"
          required
          type="email"
          name="to"
          defaultValue={row.email || get('cariler', row.party)?.email}
        />
        <Input label="Konu" name="subject" required defaultValue={subject} />
        <Textarea label="İleti" name="body" defaultValue={text} />
        <p className="hint">Bu taslak yalnızca tarayıcınızda saklanır. E-posta gönderilmez.</p>
      </Form>
    </Modal>
  )
}
export function PriceDialog({ row: x, close }: Omit<Props, 'table'>) {
  const { rows, choices, pricing, fx } = useDemo()
  const [party, setParty] = useState(rows('cariler')[0]?.id || '')
  return (
    <Modal open title="Son fiyatlar" onClose={close}>
      <Select
        label="Cari"
        options={choices('cariler')}
        value={party}
        onChange={(e) => setParty(e.target.value)}
      />
      {invoices.map((t, i) => (
        <div className="mt" key={t}>
          <b>{i ? 'Alış' : 'Satış'}</b>
          {pricing(t, party, x.id, '').map((p, j) => (
            <div key={j} className="sumrow">
              <span>
                {p.title} {'url' in p && <DemoLink path={p.url}>{p.ref}</DemoLink>}
              </span>
              <b>{fx.show(p.price, p.currency)}</b>
            </div>
          ))}
        </div>
      ))}
    </Modal>
  )
}
