import { useState } from 'react'
import { Sidebar } from '@defter/ui'
import { NavigationContext } from '@defter/ui/shell'

export default function Example() {
  const [path, setPath] = useState('/ozet')

  return (
    <NavigationContext value={setPath}>
      <Sidebar
        label="Kitaplık"
        activeHref={path}
        items={[{ href: '/ozet', label: 'Özet', icon: 'house' }]}
        groups={[
          {
            title: 'Klasörler',
            items: [
              { href: '/notlar', label: 'Notlar', icon: 'notebook-text', count: 8 },
              { href: '/arsiv', label: 'Arşiv', icon: 'archive', count: 3 },
            ],
          },
        ]}
        footer={{ label: 'Seçili yol: ' + path }}
      />
    </NavigationContext>
  )
}
