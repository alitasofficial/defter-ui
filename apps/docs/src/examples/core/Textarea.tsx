import { useState } from 'react'
import { Textarea } from '@defter/ui'

export default function Example() {
  const [text, setText] = useState('İlk taslağı paylaş.\nGeri bildirimleri topla.')

  return (
    <Textarea
      label="Yapılacaklar"
      rows={4}
      maxLength={180}
      hint={text.length + ' / 180 karakter'}
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  )
}
