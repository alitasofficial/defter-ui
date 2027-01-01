import { Accordion } from '@defter/ui'
export default function Example() {
  return (
    <Accordion
      defaultValue="date"
      items={[
        { value: 'date', label: 'İşlem tarihi', content: 'Belge üzerinde görünen tarih.' },
        { value: 'term', label: 'Vade tarihi', content: 'Ödemenin beklendiği son gün.' },
      ]}
    />
  )
}
