import { useState } from 'react'
import { Card, PageHeader, Stack } from '@defter/ui'
import { Frame, NavigationContext } from '@defter/ui/shell'

export default function Example() {
  const [path, setPath] = useState('/notlar')
  const archived = path === '/arsiv'

  return (
    <NavigationContext value={setPath}>
      <Frame
        header={<strong>Kitaplık</strong>}
        navigationKey={path}
        sidebar={{
          label: 'Kitaplık bölümleri',
          activeHref: path,
          items: [
            { href: '/notlar', label: 'Notlar', icon: 'notebook-text' },
            { href: '/arsiv', label: 'Arşiv', icon: 'archive' },
          ],
        }}
      >
        <Stack>
          <PageHeader title={archived ? 'Arşiv' : 'Notlar'} />
          <Card>{archived ? 'Eski taslaklar' : 'Toplantı gündemi'}</Card>
        </Stack>
      </Frame>
    </NavigationContext>
  )
}
