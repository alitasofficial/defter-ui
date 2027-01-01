import { useState } from 'react'
import { SearchInput, Stack } from '@defter/ui'
import { norm } from '@defter/ui/utils'

const cities = ['Ankara', 'Çanakkale', 'Eskişehir', 'İzmir', 'Şanlıurfa']

export default function Example() {
  const [query, setQuery] = useState('')
  const results = cities.filter((city) => norm(city).includes(norm(query)))

  return (
    <Stack>
      <SearchInput
        label="Şehir ara"
        placeholder="Şehir ara"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <output>{results.join(' · ') || 'Şehir bulunamadı.'}</output>
    </Stack>
  )
}
