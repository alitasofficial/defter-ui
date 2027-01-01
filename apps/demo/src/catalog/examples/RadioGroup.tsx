import { RadioGroup } from '@defter/ui'

export default function Example() {
  return (
    <RadioGroup
      name="delivery"
      label="Teslimat"
      defaultValue="email"
      options={[
        ['email', 'E-posta'],
        ['paper', 'Kağıt'],
      ]}
    />
  )
}
