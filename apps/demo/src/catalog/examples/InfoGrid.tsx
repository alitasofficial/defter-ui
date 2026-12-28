import { InfoGrid } from '@defter/ui'

export default function Example() {
  return (
    <InfoGrid
      items={[
        ['Kod', 'CR-001'],
        ['Grup', 'Yapı'],
        ['Para birimi', 'TRY'],
        ['Telefon', '0 (000) 555 01 01'],
      ]}
    />
  )
}
