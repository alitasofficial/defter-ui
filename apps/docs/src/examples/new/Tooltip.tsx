import { Button, Tooltip } from '@defter/ui'
export default function Example() {
  return (
    <Tooltip label="Tutar, seçilen satırların toplamıdır.">
      <Button icon="circle-help" aria-label="Toplam hakkında yardım" />
    </Tooltip>
  )
}
