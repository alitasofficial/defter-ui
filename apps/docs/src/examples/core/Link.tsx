import { Link } from '@defter/ui'

export default function Example() {
  const text = 'Başlık: Çalışma notları\nTarih: 15 Mayıs'
  return (
    <Link href={'data:text/plain;charset=utf-8,' + encodeURIComponent(text)} download="notlar.txt">
      Çalışma notlarını indir (TXT)
    </Link>
  )
}
