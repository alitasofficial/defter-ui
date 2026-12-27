import { useState, type ReactNode } from 'react'
import { useDemo } from '../app/Demo'
import { Button, Checkbox, Icon, PageHeader, Tabs } from '../components'
import { navItems, standard } from '../domain/navigation'

const children: Record<string, string[]> = {
  'bank-and-cash-accounts': [
    'receipts',
    'payments',
    'inter-account-transfers',
    'papers',
    'bank-reconciliations',
    'account-movements',
    'expenses',
  ],
  vehicles: ['shipments'],
  cariler: [
    'party-movements',
    'contact-moves',
    'sales-quotes',
    'sales-orders',
    'sales-invoices',
    'delivery-notes',
    'purchase-quotes',
    'purchase-orders',
    'purchase-invoices',
    'goods-receipts',
  ],
  'sales-invoices': ['credit-notes', 'late-payment-fees', 'billable-time', 'withholding-tax-receipts'],
  'purchase-invoices': ['debit-notes'],
  'inventory-items': [
    'stock-counts',
    'stock-adjustments',
    'inventory-transfers',
    'inventory-write-offs',
    'production-orders',
  ],
  employees: ['payslips'],
  'fixed-assets': ['depreciation-entries'],
  'intangible-assets': ['amortization-entries'],
}
const popular = new Set([
  'bank-and-cash-accounts',
  'receipts',
  'payments',
  'bank-reconciliations',
  'cariler',
  'sales-invoices',
  'purchase-invoices',
  'employees',
  'payslips',
])
const items = new Map(navItems.map(([key, name, icon]) => [key, { name, icon }]))
const ids = Array.from(items.keys()).filter(
  (k) => !['summary-view', 'tabs-form', 'reports', 'settings', 'papers', 'contact-moves'].includes(k),
)
ids.splice(ids.indexOf('inter-account-transfers') + 1, 0, 'papers')
ids.splice(ids.indexOf('cariler') + 1, 0, 'contact-moves')
ids.push('reports', 'settings')
const nested = new Set(Object.values(children).flat())
const roots = ids.filter((k) => !nested.has(k))
function initialOrder(visible: string[], saved: string[] = []) {
  const enabled = visible.filter((k) => ids.includes(k))
  const partial = [...new Set(saved.filter((k) => ids.includes(k)))]
  const list = partial.filter((k) => enabled.includes(k)).join() === enabled.join() ? partial : enabled
  for (const k of ids)
    if (!list.includes(k)) {
      const next = ids.slice(ids.indexOf(k) + 1).find((n) => list.includes(n))
      list.splice(next ? list.indexOf(next) : list.length, 0, k)
    }
  return list
}
export default function Modules() {
  const { company, change, go, toast } = useDemo()
  const [tab, setTab] = useState('choose')
  const [enabled, setEnabled] = useState(() => new Set(company.visible.filter((k) => ids.includes(k))))
  const [order, setOrder] = useState(() => initialOrder(company.visible, company.menuOrder))
  const visible = order.filter((k) => enabled.has(k))
  function apply() {
    change((c) => {
      c.visible = ['summary-view', ...visible, 'tabs-form']
      c.menuOrder = order
    }, 'Menü düzenlendi')
    go('summary-view')
    toast('Menü güncellendi.')
  }
  function reset() {
    setOrder(ids)
    setEnabled(new Set(ids.filter((k) => standard.includes(k))))
  }
  function tree(keys: string[]): ReactNode {
    return (
      <ul>
        {keys.map((k) => {
          const { name } = items.get(k)!
          return (
            <li key={k}>
              <div className="module-row">
                <Checkbox
                  aria-label={name}
                  label={
                    <span>
                      {name}
                      {popular.has(k) && <small>Popüler</small>}
                    </span>
                  }
                  checked={enabled.has(k)}
                  onChange={() => {
                    const next = new Set(enabled)
                    if (next.has(k)) next.delete(k)
                    else next.add(k)
                    setEnabled(next)
                  }}
                />
                <a href={'#' + k} aria-label={name + ' ekranını aç'}>
                  Aç
                </a>
              </div>
              {children[k] && tree(children[k])}
            </li>
          )
        })}
      </ul>
    )
  }
  function reorder(k: string, delta: number) {
    const next = [...order]
    const a = next.indexOf(k),
      b = next.indexOf(visible[visible.indexOf(k) + delta])
    if (a < 0 || b < 0) return
    next[a] = order[b]
    next[b] = order[a]
    setOrder(next)
    requestAnimationFrame(() => {
      const row = document.getElementById('order-' + k)
      if (!row?.contains(document.activeElement))
        row?.querySelector('button:enabled')?.scrollIntoView({ block: 'nearest' })
      row?.scrollIntoView({ block: 'nearest' })
    })
  }
  return (
    <>
      <div className="module-head">
        <PageHeader
          title="Modüller"
          actions={
            <>
              <Button onClick={reset} icon="rotate-ccw">
                Varsayılanlara dön
              </Button>
              <Button onClick={apply} icon="check" variant="primary">
                Uygula
              </Button>
            </>
          }
        />
      </div>
      <section className="panel module-panel">
        <div className="panel-head">
          <Tabs
            value={tab}
            onChange={setTab}
            label="Modüller"
            items={[
              { value: 'choose', label: 'Modül seçimi' },
              { value: 'order', label: 'Menü sırası' },
            ]}
          />
          {tab === 'choose' && (
            <button
              className="link"
              disabled={enabled.size === ids.length}
              onClick={() => setEnabled(new Set(ids))}
            >
              Tümünü seç
            </button>
          )}
        </div>
        {tab === 'choose' ? (
          <div id="nav-list">{tree(roots)}</div>
        ) : (
          <div id="nav-order">
            <p className="muted">
              Oklarla sol menüdeki sırayı değiştirin. Özet her zaman en üstte kalır.
            </p>
            {['summary-view', ...visible].map((k, i) => {
              const { icon, name } = items.get(k)!
              return (
                <div key={k} id={'order-' + k} className="module-sort">
                  <Icon name={icon} />
                  <span>{name}</span>
                  {i === 0 ? (
                    <small className="muted">Sabit</small>
                  ) : (
                    <>
                      <Button
                        size="small"
                        icon="chevron-up"
                        aria-label={name + ' yukarı'}
                        disabled={i === 1}
                        onClick={() => reorder(k, -1)}
                      />
                      <Button
                        size="small"
                        icon="chevron-down"
                        aria-label={name + ' aşağı'}
                        disabled={i === visible.length}
                        onClick={() => reorder(k, 1)}
                      />
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
