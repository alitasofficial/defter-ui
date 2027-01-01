import { useState } from 'react'
import { Breadcrumbs, Link, Stack } from '@defter/ui'
import { NavigationContext } from '@defter/ui/shell'

export default function Example() {
  const [path, setPath] = useState('/arsiv/ocak')
  const inFolder = path === '/arsiv/ocak'

  return (
    <NavigationContext value={setPath}>
      <Stack>
        <Breadcrumbs
          items={
            inFolder ? [{ label: 'Arşiv', href: '/arsiv' }, { label: 'Ocak' }] : [{ label: 'Arşiv' }]
          }
        />
        {inFolder ? <span>Ocak notları.txt</span> : <Link href="/arsiv/ocak">Ocak klasörünü aç</Link>}
      </Stack>
    </NavigationContext>
  )
}
