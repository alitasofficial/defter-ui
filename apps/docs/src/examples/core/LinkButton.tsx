import { useState } from 'react'
import { LinkButton, Stack } from '@defter/ui'
import { NavigationContext } from '@defter/ui/shell'

export default function Example() {
  const [path, setPath] = useState('/dosyalar')
  const archived = path === '/arsiv'

  return (
    <NavigationContext value={setPath}>
      <Stack variant="actions">
        <LinkButton href={archived ? '/dosyalar' : '/arsiv'} icon={archived ? 'arrow-left' : 'archive'}>
          {archived ? 'Dosyalara dön' : 'Arşive git'}
        </LinkButton>
        <output>{archived ? 'Arşiv: 3 dosya' : 'Dosyalar: 12 dosya'}</output>
      </Stack>
    </NavigationContext>
  )
}
