import { Modal, Select } from '@defter/ui'
import { useState } from 'react'
import DemoLink from '../../app/DemoLink'
import { useDemo } from '../../app/Demo'
import { invoices } from '../../domain/navigation'
import type { Row } from '../../domain/types'

export function PriceDialog({ row: x, close }: { row: Row; close: () => void }) {
  const { rows, choices, pricing, unitPrice } = useDemo()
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
              <b>{unitPrice(p.price, p.currency)}</b>
            </div>
          ))}
        </div>
      ))}
    </Modal>
  )
}
