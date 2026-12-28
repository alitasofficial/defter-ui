import { Input, InputGroup } from '@defter/ui'

export default function Example() {
  return (
    <div className="grouped-fields">
      <InputGroup suffix="kg">
        <Input label="Net ağırlık" className="right" inputMode="decimal" defaultValue="24,5" />
      </InputGroup>
      <InputGroup prefix="SF-">
        <Input label="Belge numarası" defaultValue="2027-001" />
      </InputGroup>
      <InputGroup suffix="TRY">
        <Input label="Hesaplanan tutar" className="right" value="13.500,00" readOnly />
      </InputGroup>
    </div>
  )
}
