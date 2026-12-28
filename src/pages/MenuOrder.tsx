import { useState } from 'react'
import { useDemo } from '../app/Demo'
import { Button, Checkbox, Icon, Input, Modal, Select } from '../components'
import { assignGroup, menuItems, menuSections, saveMenuGroup } from '../domain/menu'
import { norm, uid } from '../domain/values'
import type { MenuGroup, MenuGrouping } from '../domain/types'

type OrderProps = {
  visible: string[]
  grouping: MenuGrouping
  onChange: (next: MenuGrouping) => void
  reorder: (key: string, neighbor: string) => void
}

function MoveButtons({
  name,
  index,
  length,
  move,
}: {
  name: string
  index: number
  length: number
  move: (target: number) => void
}) {
  return (
    <>
      <Button
        size="small"
        icon="chevron-up"
        aria-label={name + ' yukarı'}
        title="Yukarı taşı"
        disabled={index === 0}
        onClick={() => move(index - 1)}
      />
      <Button
        size="small"
        icon="chevron-down"
        aria-label={name + ' aşağı'}
        title="Aşağı taşı"
        disabled={index === length - 1}
        onClick={() => move(index + 1)}
      />
    </>
  )
}

function GroupEditor({
  group,
  groups,
  visible,
  save,
  close,
}: {
  group: MenuGroup
  groups: MenuGroup[]
  visible: string[]
  save: (group: MenuGroup) => void
  close: () => void
}) {
  const [name, setName] = useState(group.title)
  const [members, setMembers] = useState(() => new Set(group.modules))
  const [error, setError] = useState('')
  const editing = groups.some((g) => g.id === group.id)
  function submit() {
    const title = name.trim().replace(/\s+/g, ' ')
    if (!title) return setError('Grup adı girin.')
    if (
      norm(title) === 'grupsuz' ||
      groups.some((g) => g.id !== group.id && norm(g.title) === norm(title))
    )
      return setError('Bu ad zaten kullanılıyor. Başka bir grup adı girin.')
    save({ ...group, title, modules: [...members] })
  }
  return (
    <Modal
      open
      title={editing ? 'Grubu düzenle' : 'Grup ekle'}
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button variant="primary" type="submit" form="menu-group-form" icon="check">
            {editing ? 'Kaydet' : 'Ekle'}
          </Button>
        </>
      }
    >
      <form
        id="menu-group-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <Input
          label="Grup adı"
          value={name}
          required
          maxLength={60}
          error={error}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
        />
        {visible.length > 0 && (
          <>
            <p className="muted mt mb">Seçtiğiniz modüller bu gruba taşınır.</p>
            <div className="group-members" role="group" aria-label="Gruptaki modüller">
              {visible.map((key) => (
                <Checkbox
                  key={key}
                  label={menuItems.get(key)!.name}
                  checked={members.has(key)}
                  onChange={(e) => {
                    const next = new Set(members)
                    if (e.target.checked) next.add(key)
                    else next.delete(key)
                    setMembers(next)
                  }}
                />
              ))}
            </div>
          </>
        )}
      </form>
    </Modal>
  )
}

export default function MenuOrder({ visible, grouping, onChange, reorder }: OrderProps) {
  const { ask } = useDemo()
  const [editing, setEditing] = useState<MenuGroup | null>(null)
  const { groups, enabled } = grouping
  const sections = menuSections(visible, grouping)
  const options = [['', 'Grupsuz'] as const, ...groups.map((g) => [g.id, g.title] as const)]

  function update(next: MenuGroup[]) {
    onChange({ ...grouping, groups: next })
  }
  function revealRow(id: string, focus?: string) {
    requestAnimationFrame(() => {
      const row = document.getElementById(id)
      row?.scrollIntoView({ block: 'nearest' })
      if (focus) row?.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true })
    })
  }
  function moveGroup(index: number, target: number) {
    const next = [...groups]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    update(next)
    revealRow('group-' + moved.id)
  }
  function saveGroup(group: MenuGroup) {
    update(saveMenuGroup(groups, group))
    setEditing(null)
    revealRow('group-' + group.id, 'button')
  }
  function removeGroup(group: MenuGroup) {
    ask({
      title: 'Grup silinsin mi?',
      body: '“' + group.title + '” grubu silinecek. Modüller grupsuz olarak kalacak.',
      accept: 'Grubu sil',
      run: () => update(groups.filter((g) => g.id !== group.id)),
    })
  }
  function rows(keys: string[], groupId = '') {
    return keys.map((key, index) => {
      const { name, icon } = menuItems.get(key)!
      return (
        <div className="module-sort" id={'order-' + key} key={key}>
          <Icon name={icon} />
          <span>{name}</span>
          {enabled && (
            <Select
              aria-label={name + ' grubu'}
              value={groupId}
              options={options}
              onChange={(e) => {
                update(assignGroup(groups, key, e.target.value))
                revealRow('order-' + key, 'select')
              }}
            />
          )}
          <MoveButtons
            name={name}
            index={index}
            length={keys.length}
            move={(target) => reorder(key, keys[target])}
          />
        </div>
      )
    })
  }
  const summary = menuItems.get('summary-view')!
  return (
    <div id="nav-order">
      <div className="between module-group-options">
        <Checkbox
          label="Menüyü gruplandır"
          checked={enabled}
          onChange={(e) => onChange({ ...grouping, enabled: e.target.checked })}
        />
        {enabled && (
          <Button
            size="small"
            icon="plus"
            onClick={() => setEditing({ id: uid(), title: '', modules: [] })}
          >
            Grup ekle
          </Button>
        )}
      </div>
      <p className="muted">
        {enabled
          ? 'Listeden modülün grubunu seçin. Grup ve modül sırasını oklarla değiştirin.'
          : 'Oklarla sol menüdeki sırayı değiştirin. Özet her zaman en üstte kalır.'}
      </p>
      <div id="order-summary-view" className="module-sort">
        <Icon name={summary.icon} />
        <span>{summary.name}</span>
        <small className="muted">Sabit</small>
      </div>
      {rows(sections.loose)}
      {sections.groups.map((group, index) => (
        <div key={group.id} role="group" aria-label={group.title}>
          <div className="module-sort module-group" id={'group-' + group.id}>
            <h2>{group.title}</h2>
            <Button
              size="small"
              icon="pencil"
              variant="ghost"
              title="Grubu düzenle"
              aria-label={group.title + ' grubunu düzenle'}
              onClick={() => setEditing(groups[index])}
            />
            <Button
              size="small"
              icon="trash-2"
              variant="ghost"
              title="Grubu sil"
              aria-label={group.title + ' grubunu sil'}
              onClick={() => removeGroup(group)}
            />
            <MoveButtons
              name={group.title + ' grubu'}
              index={index}
              length={groups.length}
              move={(target) => moveGroup(index, target)}
            />
          </div>
          {rows(group.modules, group.id)}
          {!group.modules.length && (
            <p className="muted">Bu grupta görünür modül yok. Boş gruplar menüde gösterilmez.</p>
          )}
        </div>
      ))}
      {editing && (
        <GroupEditor
          group={editing}
          groups={groups}
          visible={visible}
          save={saveGroup}
          close={() => setEditing(null)}
        />
      )}
    </div>
  )
}
