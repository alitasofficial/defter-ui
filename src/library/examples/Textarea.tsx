import { Textarea } from '../../components'

export default function Example() {
  return (
    <Textarea
      label="Açıklama"
      placeholder="Belge açıklaması"
      maxLength={250}
      hint="En fazla 250 karakter."
    />
  )
}
