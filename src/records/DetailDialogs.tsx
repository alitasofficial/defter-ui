import { useState } from 'react'
import { useDemo } from '../app/Demo'
import { Button, Input, Modal, Select, Textarea } from '../components'
import { invoices, itemTable, single, pathFor } from '../domain/navigation'
import { decimal, settingsOf, uid } from '../domain/values'
import type { Row } from '../domain/types'
import { conversion } from './actions'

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
      <form
        id="mail-form"
        className="stack"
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
      </form>
    </Modal>
  )
}
export function ReturnDialog({ table: t, row: x, close }: Props) {
  const m = useDemo()
  const { label, num, go, remaining, toast } = m
  const dest = t === invoices[0] ? 'credit-notes' : 'debit-notes'
  const available = remaining(dest, x, '')
  return (
    <Modal
      open
      title={'Kısmi iade · ' + x.ref}
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button type="submit" form="return-form" variant="primary">
            İadeyi hazırla
          </Button>
        </>
      }
    >
      <p className="hint">İade edilecek miktarları girin. Boş satırlar alınmaz.</p>
      <form
        id="return-form"
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const lines = []
          for (const [k, v] of new FormData(e.currentTarget)) {
            if (!String(v).trim()) continue
            const index = Number(k),
              qty = decimal(v, 6)
            if (!(qty >= 0 && qty <= available[index]))
              return toast('İade edilebilir miktarı kontrol edin.')
            if (qty) lines.push({ ...x.lines![index], sourceLine: index, qty })
          }
          if (!lines.length) return toast('En az bir miktar girin.')
          go(dest + '/new', { ...conversion(t, x, dest, m), lines, description: x.ref + ' · İade' })
        }}
      >
        {x.lines?.map(
          (l, i) =>
            available[i] > 0 && (
              <Input
                key={i}
                label={
                  (label(itemTable, l.item) || l.description) +
                  ' · Kalan ' +
                  num(available[i], 3) +
                  ' ' +
                  l.unit
                }
                name={String(i)}
                inputMode="decimal"
              />
            ),
        )}
      </form>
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
                {p.title} {'url' in p && <a href={'#' + p.url}>{p.ref}</a>}
              </span>
              <b>{fx.show(p.price, p.currency)}</b>
            </div>
          ))}
        </div>
      ))}
    </Modal>
  )
}
export function QuoteDialog({ table, row, close }: Props) {
  const { put } = useDemo()
  const [state, setState] = useState(row.quoteState || 'Taslak')
  return (
    <Modal
      open
      title="Teklif durumu"
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button
            variant="primary"
            onClick={() => {
              if (put(table, { ...row, quoteState: state })) close()
            }}
          >
            Kaydet
          </Button>
        </>
      }
    >
      <Select
        label="Durum"
        value={state}
        options={['Taslak', 'Gönderildi', 'Kabul edildi', 'Reddedildi']}
        onChange={(e) => setState(e.target.value)}
      />
    </Modal>
  )
}
