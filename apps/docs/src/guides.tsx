import { useState } from 'react'
import {
  DefterProvider,
  Button,
  Link,
  Icon,
  Stack,
  Badge,
  Table,
  AmountText,
  Select,
  useDefter,
  type IconName,
} from '@defter/ui'
import info from 'virtual:defter-api'
import { groups, href, library, byName, version, repo } from './library'
import { Code } from './reference'
import Exact from './recipes/Exact'
import Selection from './recipes/Selection'
import Paste from './recipes/Paste'
import exact from './recipes/Exact.tsx?raw'
import selection from './recipes/Selection.tsx?raw'
import paste from './recipes/Paste.tsx?raw'

const highlights: [string, IconName, string][] = [
  ['MoneyInput', 'coins', 'Parasal değerler'],
  ['DataTable', 'table-2', 'Veri tabloları'],
  ['EditableRows', 'list-checks', 'Satır düzenleme'],
  ['PeriodPicker', 'calendar-days', 'Mali dönemler'],
  ['MultiSelect', 'list-filter', 'Çoklu seçim'],
  ['DefterProvider', 'palette', 'Tema ve dil'],
]
export function Welcome() {
  const { density } = useDefter()
  return (
    <article className="ref-article">
      <div className="ref-hero">
        <div className="ref-eyebrow">
          <span /> REACT 19 &nbsp;/&nbsp; TYPESCRIPT
        </div>
        <h1>
          Finans ekranları için <em>Defter UI</em>
        </h1>
        <p>
          Hassas para girişi, klavyeyle satır düzenleme ve denetlenebilir veri tabloları için{' '}
          {library.length} React bileşeni.
        </p>
        <div className="ref-links">
          <Link className="ref-cta" href={href('kurulum')}>
            Kuruluma başla <Icon name="arrow-up-right" />
          </Link>
          <Link href={href('bilesenler')}>
            Tüm bileşenler <Icon name="chevron-right" size="small" />
          </Link>
        </div>
      </div>
      <div className="ref-ledger">
        <div className="ref-bar">
          <div>
            <span className="ref-live" /> Canlı örnek
          </div>
          <span>Table · AmountText · Badge</span>
        </div>
        <Table
          label="Örnek ödemeler"
          headers={['Açıklama', 'Durum', 'Tutar']}
          numeric={[2]}
          rows={[
            ['Malzeme alımı', <Badge tone="success">Ödendi</Badge>, <AmountText value="24850.00" />],
            ['Nakliye', <Badge tone="warning">Bekliyor</Badge>, <AmountText value="1240.50" />],
            [
              'Hizmet iadesi',
              <Badge tone="neutral">İade</Badge>,
              <AmountText value="-360.00" negativeDisplay="parentheses" />,
            ],
          ]}
        />
        <div className="ref-caption">
          Üst çubuktan yoğunluğu değiştirin. Satır yüksekliği:{' '}
          <strong>{density === 'wide' ? '43' : '35'} px</strong> · standart metinli satır
        </div>
      </div>
      <section>
        <div className="ref-title">
          <h2>Öne çıkanlar</h2>
          <Link href={href('tarifler')}>Uygulama örnekleri →</Link>
        </div>
        <div className="ref-cards">
          {highlights.map(([name, icon, title]) => (
            <Link key={name} href={href(name)}>
              <div>
                <Icon name={icon} size="large" />
                <Icon name="arrow-up-right" />
              </div>
              <strong>{title}</strong>
              <code>{name}</code>
            </Link>
          ))}
        </div>
      </section>
    </article>
  )
}
export function Install() {
  return (
    <article className="ref-article">
      <header className="ref-intro">
        <div className="ref-meta">Başlarken</div>
        <h1>Kurulum</h1>
        <p>
          React ve React DOM 19 gereklidir. ESM kullanan projeler için TypeScript bildirimleri, stiller
          ve Inter yazı tipleri pakete dahildir.
        </p>
      </header>
      <section>
        <h2>1. Paketi edinin</h2>
        <p>
          Kaynak depoda Node.js 24 ve pnpm 11 ile arşivi oluşturun. Komutları{' '}
          <Link href={repo}>Defter UI deposunun</Link> kökünde çalıştırın.
        </p>
        <Code
          title="Terminal · Defter UI"
          text={
            'pnpm install --frozen-lockfile\npnpm --filter @defter/ui pack --pack-destination "$PWD/dist"'
          }
        />
        <p>Oluşan arşivi kendi uygulamanızın dizinine kopyalayıp kurun.</p>
        <Code title="Terminal · uygulamanız" text={'pnpm add ./defter-ui-' + version + '.tgz'} />
        <p>
          {info.publicPackage
            ? 'npm sürümünü yüklemeden önce paket ve sürümü kayıt merkezinden doğrulayın.'
            : 'Bu sürüm yerel arşiv olarak dağıtılıyor. npm üzerinden kurulum gerektirmez.'}
        </p>
      </section>
      <section>
        <h2>2. Stilleri bir kez yükleyin</h2>
        <p>
          İlk örnek için bir sağlayıcı zorunlu değil. Stil kapsamı dışındaki sayfa kontrolleri değişmez.
        </p>
        <Code
          text={`import { Input } from '@defter/ui'
import '@defter/ui/styles.css'

export default function App() {
  return (
    <main data-defter-ui="">
      <Input label="Hesap adı" name="name" required />
    </main>
  )
}`}
        />
      </section>
      <section>
        <h2>3. Kapsamı yapılandırın</h2>
        <p>
          Yerel tema veya dil gerektiğinde <Link href={href('DefterProvider')}>DefterProvider</Link>{' '}
          kullanın. Bileşen özelindeki değer, merkezi varsayılanın önüne geçer.
        </p>
        <Code text={byName('DefterProvider')!.code} />
      </section>
      <section>
        <h2>Sunucuda render</h2>
        <p>
          İlk istemci çıktısı için sunucuyla aynı dil, iş günü ve yoğunluğu verin. Adres çubuğu ve
          depolama gibi tarayıcı verilerini bağlanma sonrasına bırakın. Çerçeve ve yardımcılar sırasıyla{' '}
          <code>@defter/ui/shell</code> ve <code>@defter/ui/utils</code> içindedir.
        </p>
      </section>
    </article>
  )
}
export function Design() {
  const [color, choose] = useState('#145e55')
  return (
    <article className="ref-article">
      <header className="ref-intro">
        <div className="ref-meta">Temeller</div>
        <h1>Tema ve yoğunluk</h1>
        <p>
          Aynı ekranda iki bağımsız kapsam kullanın. Renk ve yazı ailesi temaya; satır aralığı yoğunluğa
          aittir.
        </p>
      </header>
      <section>
        <h2>Değişkenleri deneyin</h2>
        <div className="ref-sample">
          <Stack variant="fields">
            <Select
              label="Vurgu"
              options={['#145e55', '#604295', '#185794']}
              value={color}
              onChange={(e) => choose(e.currentTarget.value)}
            />
            <DefterProvider theme={{ colors: { primaryFill: color } }}>
              <Button variant="primary">Örnek düğme</Button>
            </DefterProvider>
          </Stack>
        </div>
        <Code
          text={`<DefterProvider locale="tr-TR" density="wide"
  theme={{ colors: { primaryFill: '${color}' } }}
  defaults={{ Button: { size: 'large' } }}>
  <Button variant="primary">Kaydet</Button>
</DefterProvider>`}
        />
      </section>
      <section>
        <h2>Ölçüler</h2>
        <Table
          label="Yoğunluk ölçüleri"
          headers={['Öğe', 'Klasik', 'Ferah']}
          rows={[
            ['Satır iç boşluğu', '8 px', '12 px'],
            ['Gezinme satırı', '30 px', '36 px'],
            ['Varsayılan kontrol', '27 px', '27 px'],
            ['Gövde metni', '12 / 18 px', '12 / 18 px'],
          ]}
        />
        <p>
          Metin ölçüleri 16 px köke göredir ve kullanıcı yakınlaştırmasıyla değişir. Sayıların
          karşılaştırılabilir olması için eş genişlikli rakamlar kullanılır.
        </p>
      </section>
      <section>
        <h2>Yerel biçimler</h2>
        <p>
          <code>tr-TR</code> ve <code>en-US</code> giriş biçimleri desteklenir. Dil değiştirirken yarım
          taslağı otomatik çevirmeyin. Metin ve ayrıştırma biçimini birlikte değiştirin. Uygulamaya özgü
          etiketleri kendiniz verin.
        </p>
        <div className="ref-languages">
          {['tr-TR', 'en-US'].map((locale) => (
            <DefterProvider key={locale} locale={locale}>
              <code>{locale}</code>
              <AmountText value="123456.75" currency="USD" />
            </DefterProvider>
          ))}
        </div>
      </section>
    </article>
  )
}
export function Recipes() {
  return (
    <article className="ref-article">
      <header className="ref-intro">
        <div className="ref-meta">Rehber</div>
        <h1>Uygulama örnekleri</h1>
        <p>Birden fazla bileşenin birlikte kullanımı. Denemeler yalnızca bu sayfada kalır.</p>
      </header>
      <section>
        <h2>Kayıpsız birim fiyat</h2>
        <p>
          Virgülden sonra dört basamak girin. Yarım değeri sıfıra çevirmeyin; yalnızca geçerli metni iş
          katmanına aktarın.
        </p>
        <div className="ref-sample">
          <Exact />
        </div>
        <Code text={exact} />
      </section>
      <section>
        <h2>Seçime bağlı toplam</h2>
        <p>
          Satır seçin, bir sütunu gizleyin ve CSV kapsamını karşılaştırın. Tutarlar bu örnekte tam
          liradır; toplamı uygulama hesaplar.
        </p>
        <div className="ref-sample">
          <Selection />
        </div>
        <Code text={selection} />
      </section>
      <section>
        <h2>Çok satırlı giriş</h2>
        <p>
          Örnek satırları kopyalayıp ilk kod alanına yapıştırın. Enter ile ilerleyin. Bir tutarın sonuna
          üçüncü basamağı ekleyerek hata durumunu deneyin.
        </p>
        <Code title="TSV" text={'B-2\t120,50\nC-3\t75,25'} />
        <div className="ref-sample">
          <Paste />
        </div>
        <Code text={paste} />
      </section>
    </article>
  )
}
export function Browse() {
  const [selected, setSelected] = useState('')
  return (
    <article className="ref-article">
      <header className="ref-intro">
        <div className="ref-meta">Dizin</div>
        <h1>Bileşenler</h1>
        <p>
          {library.length} bağımsız örnek. Bir kontrol seçerek kodu, özellikleri ve klavye davranışını
          inceleyin.
        </p>
      </header>
      <Stack variant="actions">
        {['', ...groups].map((group) => (
          <Button
            key={group}
            variant={selected === group ? 'primary' : 'default'}
            aria-pressed={selected === group}
            onClick={() => setSelected(group)}
          >
            {group || 'Tümü'}
          </Button>
        ))}
      </Stack>
      {groups
        .filter((group) => !selected || group === selected)
        .map((group) => (
          <section key={group}>
            <h2>{group}</h2>
            <div className="ref-browse">
              {library
                .filter((x) => x.category === group)
                .map((x) => (
                  <Link key={x.name} href={href(x.name)}>
                    <strong>{x.name}</strong>
                    <span>{x.summary}</span>
                  </Link>
                ))}
            </div>
          </section>
        ))}
    </article>
  )
}
export function Releases() {
  return (
    <article className="ref-article">
      <header className="ref-intro">
        <div className="ref-meta">v{version}</div>
        <h1>Sürüm ve geçiş</h1>
        <p>
          Önce küçük bir akışı taşıyın. Kayıtları, klavye davranışını ve çıktı kapsamını önceki sürümle
          karşılaştırın.
        </p>
      </header>
      <section>
        <h2>1.0.0 tabanından geçiş</h2>
        <ul>
          <li>
            <Link href={href('DateRange')}>DateRange</Link> için required artık iki ucu da zorunlu kılar.
            Önceki tek uçlu durum için <code>{'required={{ to: true }}'}</code> kullanın.
          </li>
          <li>
            <Link href={href('Brand')}>Brand</Link> kendi başına ağ isteği yapmaz. Logo için açık bir{' '}
            <code>logo</code> yolu verin.
          </li>
          <li>
            <Link href={href('MoneyInput')}>MoneyInput</Link> için taslağı koruyun. Kayıpsız işlem
            gereken alanlarda <code>onDecimalChange</code> ve <code>normalized</code> kullanın.
          </li>
          <li>
            <Link href={href('DataTable')}>DataTable</Link> sütunlarını kaydetmeden önce her birine
            kalıcı ve benzersiz bir <code>id</code> verin. Sunucu kipinde çıktılar yalnızca yüklü sayfayı
            kapsar.
          </li>
          <li>
            <Link href={href('Tabs')}>Tabs</Link> için panel vermeyen eski kullanım düğme grubu olarak
            kalır. Panel verdiğinizde sekmeler ilişkili içerik bölgelerini yönetir.
          </li>
        </ul>
      </section>
      <section>
        <h2>Lisanslar ve kaynaklar</h2>
        <p>
          <Link href={import.meta.env.BASE_URL + 'NOTICES.txt'}>
            Inter, Lucide ve React lisans bildirimleri
          </Link>{' '}
          · <Link href={repo + '/tree/main/packages/ui'}>Paketin kaynağı ve kullanım koşulları</Link>
        </p>
      </section>
      <section>
        <h2>Geri dönüş</h2>
        <p>
          Önce tüketicideki yeni özellikleri kaldırın, ardından paketi ve kilit dosyasını önceki
          doğrulanmış sürüme döndürün. Sütun kimlikleriyle kaydedilen tercihleri eski indislerle doğrudan
          kullanmayın.
        </p>
      </section>
    </article>
  )
}
