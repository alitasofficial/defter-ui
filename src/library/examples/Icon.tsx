import { Icon } from '../../components'

export default function Example() {
  return (
    <div className="inline">
      {['landmark', 'users', 'file-text', 'box', 'calendar-days', 'receipt', 'settings', 'blocks'].map(
        (name) => (
          <Icon key={name} name={name} size={20} />
        ),
      )}
    </div>
  )
}
