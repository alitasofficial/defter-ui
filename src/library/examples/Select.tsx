import { Select } from '../../components'

export default function Example() {
  return (
    <Select
      label="Para birimi"
      defaultValue="TRY"
      options={[
        ['TRY', 'Türk lirası (TRY)'],
        ['EUR', 'Avro (EUR)'],
        ['USD', 'ABD doları (USD)'],
      ]}
    />
  )
}
