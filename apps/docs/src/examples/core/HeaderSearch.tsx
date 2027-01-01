import { useState } from 'react'
import { Stack, useSearchShortcut } from '@defter/ui'
import { HeaderSearch } from '@defter/ui/shell'
import { norm } from '@defter/ui/utils'

const pages = ['Ana sayfa', 'Dosyalar', 'Klasörler', 'Ayarlar']

export default function Example() {
  const input = useSearchShortcut()
  const [query, setQuery] = useState('')
  const results = pages.filter((page) => norm(page).includes(norm(query)))

  return (
    <Stack>
      <HeaderSearch
        ref={input}
        aria-label="Sayfa ara"
        placeholder="Sayfa ara"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <output>{results.join(' · ') || 'Eşleşen sayfa yok.'}</output>
    </Stack>
  )
}
