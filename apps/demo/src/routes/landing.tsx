import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Icon, Link } from '@defter/ui'
import { Directory, Site, siteLinks, type SiteLink } from '../../../docs/src/Site'
import { featuredScreens } from '../catalog/showcase'
import { componentsUrl } from '../urls'
import { showcaseUrl } from '../site'

export const Route = createFileRoute('/landing')({
  head: () => ({
    meta: [
      { title: 'Defter UI · Finans ekranları için React bileşenleri' },
      {
        name: 'description',
        content:
          'Defter UI bileşenlerini inceleyin, dokümantasyonu okuyun ve örnek muhasebe ekranlarını Showcase’te deneyin.',
      },
    ],
    links: siteLinks,
  }),
  component: Landing,
})

const components: SiteLink[] = [
  { title: 'Parasal değerler', icon: 'coins', href: '/components/MoneyInput', caption: 'MoneyInput' },
  { title: 'Veri tabloları', icon: 'table-2', href: '/components/DataTable', caption: 'DataTable' },
  {
    title: 'Satır düzenleme',
    icon: 'list-checks',
    href: '/components/EditableRows',
    caption: 'EditableRows',
  },
]

// Fragments are not sent to the server. Resolve old bookmarks on hydration
// without loading the demo module on a normal visit to the landing page.
async function openBookmark() {
  const { hash } = window.location
  if (!hash || hash === '#icerik') return
  const catalog = componentsUrl(hash)
  if (catalog) return window.location.replace(catalog)
  const { demoUrl, isDemoPath } = await import('../domain/navigation')
  if (window.location.hash === hash && isDemoPath(hash)) {
    window.location.replace(showcaseUrl(demoUrl(hash)))
  }
}

function Landing() {
  useEffect(() => {
    void openBookmark()
    window.addEventListener('hashchange', openBookmark)
    return () => window.removeEventListener('hashchange', openBookmark)
  }, [])
  return (
    <Site current="/">
      <div className="ref-hero">
        <div className="ref-eyebrow">
          <span /> REACT 19 &nbsp;/&nbsp; TYPESCRIPT
        </div>
        <h1>
          Finans ekranları için <em>Defter UI</em>
        </h1>
        <p>
          Ön muhasebe ve iş uygulamaları için React bileşenleri. Para girişinden fatura satırlarına kadar
          her parçayı tek başına veya çalışan bir ekranda deneyin.
        </p>
        <div className="ref-links">
          <Link className="ref-cta" href="/components">
            Bileşenleri incele <Icon name="arrow-right" />
          </Link>
          <Link href="/showcase">
            Showcase’e git <Icon name="chevron-right" size="small" />
          </Link>
        </div>
      </div>
      <Directory
        title="Bileşenler"
        items={components}
        more={{ href: '/components', label: 'Tüm bileşenler' }}
      />
      <Directory
        title="Showcase"
        items={featuredScreens}
        more={{ href: '/showcase', label: 'Tüm ekranlar' }}
      />
    </Site>
  )
}
