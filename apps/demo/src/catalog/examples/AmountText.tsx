import { AmountText, InfoGrid } from '@defter/ui'

export default function Example() {
  return (
    <InfoGrid
      items={[
        ['Satış', <AmountText value={12500.5} />],
        ['İade', <AmountText value={-250} />],
        ['Döviz bakiyesi', <AmountText value={1480.75} currency="EUR" />],
      ]}
    />
  )
}
