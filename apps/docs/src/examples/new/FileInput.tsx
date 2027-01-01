import { FileInput } from '@defter/ui'
export default function Example() {
  return (
    <FileInput
      label="Hesap özeti"
      name="statement"
      accept=".csv,.xlsx"
      hint="CSV veya Excel dosyası seçin. Bu örnek yükleme yapmaz."
    />
  )
}
