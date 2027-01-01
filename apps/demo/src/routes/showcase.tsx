import { createFileRoute } from '@tanstack/react-router'
import { Directory, Site, siteLinks, type SiteLink } from '../../../docs/src/Site'
import { featuredScreens, screens } from '../catalog/showcase'
import { showcaseUrl } from '../site'

export const Route = createFileRoute('/showcase')({
  head: () => ({
    meta: [
      { title: 'Showcase · Defter UI' },
      {
        name: 'description',
        content: 'Satış faturalarından raporlara, Defter UI ile hazırlanan demo ekranları.',
      },
    ],
    links: siteLinks,
  }),
  component: Showcase,
})

const otherScreens: SiteLink[] = [
  { title: 'İşlemler', icon: 'list', href: showcaseUrl('/transactions') },
  { title: 'Şirketler', icon: 'building-2', href: showcaseUrl('/businesses') },
  { title: 'Kullanıcılar', icon: 'users', href: showcaseUrl('/users') },
  { title: 'İşlem geçmişi', icon: 'history', href: showcaseUrl('/history') },
  { title: 'E-posta taslakları', icon: 'mail', href: showcaseUrl('/emails') },
  { title: 'Destek', icon: 'circle-help', href: showcaseUrl('/help') },
]

function Showcase() {
  return (
    <Site current="/showcase">
      <header className="ref-intro">
        <h1>Showcase</h1>
        <p>
          Bir sayfa seçerek demoyu açın. Tüm ekranlar aynı örnek şirketle çalışır. Değişiklikler yalnızca
          bu tarayıcıda saklanır.
        </p>
      </header>
      <Directory title="Sık kullanılan formlar" items={featuredScreens} />
      <Directory title="Demo sayfaları" items={screens} />
      <Directory title="Diğer sayfalar" items={otherScreens} />
    </Site>
  )
}
