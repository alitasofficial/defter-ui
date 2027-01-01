import { RadioGroup } from '@defter/ui'
export default function Example() {
  return (
    <RadioGroup
      label="Vade türü"
      name="term"
      orientation="horizontal"
      required
      defaultValue="now"
      options={[['now', 'Peşin'], ['term', 'Vadeli'], { value: 'other', label: 'Özel', disabled: true }]}
    />
  )
}
