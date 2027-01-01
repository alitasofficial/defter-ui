import { demoUrl } from '../../domain/navigation'
import { demoHref } from '../../site'
import { Badge, Button, Card, Checkbox, LinkButton, PageHeader, Stack, Tabs } from '@defter/ui'
import { useState, type ReactNode } from 'react'
import { useDemo } from '../../app/Demo'
import {
  defaultGroups,
  menuGrouping,
  menuItems,
  moduleIds as ids,
  orderedModules,
} from '../../domain/menu'
import MenuOrder from './MenuOrder'

const children: Record<string, string[]> = {
  'bank-and-cash-accounts': ['receipts', 'papers'],
  cariler: ['contact-moves', 'sales-invoices'],
}
const popular = new Set(['bank-and-cash-accounts', 'receipts', 'cariler', 'sales-invoices'])
const nested = new Set(Object.values(children).flat())
const roots = ids.filter((k) => k !== 'tabs-form' && !nested.has(k))

export default function Modules({
  tab,
  onTabChange,
}: {
  tab: 'choose' | 'order'
  onTabChange: (value: string) => void
}) {
  const { company, change, go, toast, markDirty, markSaved } = useDemo()
  const [enabled, setEnabled] = useState(() => new Set(company.visible.filter((k) => ids.includes(k))))
  const [order, setOrder] = useState(() => orderedModules(company))
  const [grouping, setGrouping] = useState(() => menuGrouping(company))
  const visible = order.filter((k) => enabled.has(k))
  function apply() {
    change((c) => {
      c.visible = ['summary-view', ...visible]
      c.menuOrder = order
      c.menuGrouping = grouping
    }, 'Menü düzenlendi')
    markSaved()
    go('summary-view')
    toast('Menü güncellendi.')
  }
  function reset() {
    markDirty()
    setOrder(ids)
    setGrouping({ enabled: true, groups: defaultGroups })
    setEnabled(new Set(ids))
  }
  function tree(keys: string[]): ReactNode {
    return (
      <ul>
        {keys.map((k) => {
          const { name } = menuItems.get(k)!
          return (
            <li key={k}>
              <div className="module-row">
                <Checkbox
                  aria-label={name}
                  label={
                    <span>
                      {name} {popular.has(k) && <Badge>Popüler</Badge>}
                    </span>
                  }
                  checked={enabled.has(k)}
                  onChange={() => {
                    const next = new Set(enabled)
                    if (next.has(k)) next.delete(k)
                    else next.add(k)
                    markDirty()
                    setEnabled(next)
                  }}
                />
                <LinkButton variant="ghost" href={demoUrl(k)} aria-label={name + ' ekranını aç'}>
                  Aç
                </LinkButton>
              </div>
              {children[k] && tree(children[k])}
            </li>
          )
        })}
      </ul>
    )
  }
  function reorder(k: string, neighbor: string) {
    const next = [...order]
    const a = next.indexOf(k),
      b = next.indexOf(neighbor)
    if (a < 0 || b < 0) return
    next[a] = order[b]
    next[b] = order[a]
    markDirty()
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
      <PageHeader
        title="Modüller"
        actions={
          <LinkButton href={demoHref('/')} icon="arrow-left">
            Geri
          </LinkButton>
        }
      />
      <p className="hint">
        Değişiklikler yalnızca bu şirketin menüsüne uygulanır. Modül gizlendiğinde kayıtlar silinmez.
      </p>
      <Card
        padded={false}
        title={
          <Tabs
            value={tab}
            onChange={onTabChange}
            label="Modüller"
            items={[
              { value: 'choose', label: 'Modül seçimi' },
              { value: 'order', label: 'Menü sırası' },
            ]}
          />
        }
        extra={
          tab === 'choose' && (
            <Button
              variant="link"
              disabled={enabled.size === ids.length}
              onClick={() => {
                markDirty()
                setEnabled(new Set(ids))
              }}
            >
              Tümünü seç
            </Button>
          )
        }
      >
        {tab === 'choose' ? (
          <div id="nav-list">{tree(roots)}</div>
        ) : (
          <MenuOrder
            visible={visible}
            grouping={grouping}
            onChange={(next) => {
              markDirty()
              setGrouping(next)
            }}
            reorder={reorder}
          />
        )}
      </Card>
      <Stack variant="actions">
        <Button onClick={apply} icon="check" variant="primary">
          Uygula
        </Button>
        <Button onClick={reset} icon="rotate-ccw">
          Varsayılanlara dön
        </Button>
        <LinkButton href={demoHref('/')} variant="ghost">
          İptal
        </LinkButton>
      </Stack>
    </>
  )
}
