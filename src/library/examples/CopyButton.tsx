import { CopyButton } from '../../components'

export default function Example() {
  const reference = 'SF-2026-00148'
  return (
    <div className="inline">
      <code>{reference}</code>
      <CopyButton text={reference} />
    </div>
  )
}
