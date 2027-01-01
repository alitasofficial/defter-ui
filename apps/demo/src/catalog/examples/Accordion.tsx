import { Accordion } from '@defter/ui'

export default function Example() {
  return (
    <Accordion
      label="Bilgiler"
      defaultValue="a"
      items={[
        { value: 'a', label: 'Genel', content: 'Belge tarihi ve numarası' },
        { value: 'b', label: 'Ekler', content: 'Ekli dosyalar' },
      ]}
    />
  )
}
