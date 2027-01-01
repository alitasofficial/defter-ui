import { useRef, useState } from 'react'
import { Button, EmptyState, SearchInput, Stack } from '@defter/ui'
import { norm } from '@defter/ui/utils'

export default function Example() {
  const [query, setQuery] = useState('çizim')
  const search = useRef<HTMLInputElement>(null)
  const results = ['Plan', 'Notlar', 'Takvim'].filter((name) => norm(name).includes(norm(query)))

  return (
    <Stack>
      <SearchInput
        ref={search}
        label="Dosya ara"
        placeholder="Dosya ara"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {results.length ? (
        <output>{results.join(' · ')}</output>
      ) : (
        <EmptyState
          icon="search"
          title="Dosya bulunamadı"
          description="Başka bir sözcük deneyin veya tüm dosyaları gösterin."
          action={
            <Button
              onClick={() => {
                setQuery('')
                search.current?.focus()
              }}
            >
              Aramayı temizle
            </Button>
          }
        />
      )}
    </Stack>
  )
}
