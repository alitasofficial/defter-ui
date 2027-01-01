import { PasswordInput } from '@defter/ui'
export default function Example() {
  return (
    <PasswordInput
      label="Örnek parola"
      name="example"
      autoComplete="off"
      hint="Yalnızca örnek metin kullanın."
    />
  )
}
