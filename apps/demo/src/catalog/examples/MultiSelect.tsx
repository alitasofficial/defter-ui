import { MultiSelect } from '@defter/ui'

export default function Example() {
  return (
    <MultiSelect
      name="offices"
      label="Şubeler"
      defaultValue={['merkez']}
      options={[
        ['merkez', 'Merkez'],
        ['depo', 'Depo'],
        ['magaza', 'Mağaza'],
      ]}
    />
  )
}
