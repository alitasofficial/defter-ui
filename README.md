# Defter UI

Defter UI, React 19 ve TypeScript ile geliştirilen bir arayüz kütüphanesidir. [TanStack Start uygulaması](apps/demo), Yalçınlar ön muhasebe demosunu ve bileşen kataloğunu sunar. Her ikisi de [`@defter/ui`](packages/ui) paketini kullanır. Depoyu pnpm workspaces ve Turborepo yönetir.

- `/` altında UI demosu açılır. Menüde 12 başlık vardır. Özet, Banka ve Nakit Hesapları, Tahsilatlar, Çek ve Senetler, Cariler, Mahsup ve Virman, Satış Faturaları, Envanter Ürünleri, Yevmiye Kayıtları, Raporlar, Ayarlar ve Modüller aynı şirketle çalışır. `Ctrl+K` veya macOS’te `⌘K` ile kayıtları ve ekranları arayabilirsiniz.
- `/components` adresinde tasarım sisteminin tüm bileşenleri tek menüde listelenir. `Ctrl+K` veya `⌘K` ile ad, grup, açıklama veya özellik arayın. `Enter` eşleşen bileşeni açar. Dokümantasyon demo şirket verisini okumaz veya yazmaz.

| Ekran        | Adres                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Özet         | [Demoyu aç](https://defter-ui-codex.numerus360.com/)                                                            |
| Komponentler | [Tüm örnekler](https://defter-ui-codex.numerus360.com/components)                                               |
| Sidebar      | [Gruplu yan menü](https://defter-ui-codex.numerus360.com/components/Sidebar)                                    |
| Modüller     | [Menü ayarları](https://defter-ui-codex.numerus360.com/modules)                                                 |
| Button       | [Boyutlar](https://defter-ui-codex.numerus360.com/components/Button?ornek=ButtonSizes)                          |
| DataTable    | [Toplu işlemler](https://defter-ui-codex.numerus360.com/components/DataTable?ornek=DataTableActions)            |
| Card         | [Tablolu kartın özellikleri](https://defter-ui-codex.numerus360.com/components/Card/ozellikler?ornek=CardTable) |

## Geliştirme

Node.js 24 ve kök `package.json` dosyasında sabitlenen pnpm sürümünü kullanın. Corepack bulunan bir ortamda depoyu şu komutlarla başlatabilirsiniz.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Geliştirme sunucusu 3000 portunu kullanır. Üretim çıktısını denemek için depo kökünde `pnpm build` ve ardından `pnpm start` çalıştırın.

### Sayfalar ve adresler

[Sayfa dosyaları](apps/demo/src/routes) TanStack Router tarafından okunur. Yeni sayfaları bu dizine ekleyin. Geliştirme sunucusu veya Vite derlemesi değişince `routeTree.gen.ts` dosyasını üretir. Tip kontrolünün temiz bir kurulumda da çalışması için üretilen dosyayı ilgili sayfalarla birlikte kaydedin.

- `_demo.tsx` şirket durumunu ve uygulama çerçevesini sağlar. Veriler tarayıcıya ait olduğu için bu dal `ssr: false` kullanır. Listeler, yeni kayıtlar, detaylar ve düzenleme formları ayrıdır. Örneğin `/cariler`, `/cariler/new`, `/cariler/view/cr001` ve `/cariler/edit/cr001` doğrudan açılır.
- Raporlar `/reports/$report`, ayarlar `/settings/$setting` altında yer alır. Modüller sayfası `/modules` adresindedir. Menü sırasını doğrudan `/modules?tab=order` açar. `/tabs-form` ve `/#tabs-form` bu sayfaya yönlenir. Eski yedeklerdeki menü anahtarları korunur.
- Katalog `/components` altında sunucuda oluşturulur. Örneğin `/components/Card/kod?ornek=CardTable` adresi kod sekmesini seçilen örnekle açar. Eski `/#komponentler`, `/#koponentler`, `/#components` ve `/komponentler` bağlantıları da çalışır.
- [Adres yardımcıları](apps/demo/src/domain/navigation.ts) eski kısayolları ve `/#cariler` gibi yer imlerini güncel yollara dönüştürür. Önceden girilen kayıt kimlikleri ve sorgu parametreleri korunur.

## Ortak bileşenler

Görsel referans demodur. İki arayüzün menüleri, aramaları ve içerikleri ayrıdır. Bileşenler, tema, yazı tipleri ve sayfa yerleşimi aynı paketten gelir.

| İçe aktarma yolu        | Kullanım                                                         |
| ----------------------- | ---------------------------------------------------------------- |
| `@defter/ui`            | Bileşenler, tipler ve görünüm kancaları                          |
| `@defter/ui/shell`      | Frame, Brand, HeaderSearch, DisplayModeMenu ve NavigationContext |
| `@defter/ui/styles.css` | Uygulamanın kökünde bir kez yüklenen ortak stiller               |
| `@defter/ui/utils`      | Türkçe metin normalleştirme, CSV ve dosya indirme                |

UI paketi React ve React DOM'u tüketen uygulamadan alır. TanStack bağımlılığı uygulamada kalır. Bağlantılar tek başına normal HTML bağlantıları olarak çalışır. [Kök sayfadaki](apps/demo/src/routes/__root.tsx) `NavigationContext`, uygulama içi tıklamaları TanStack Router'a iletir. [ESLint kuralları](eslint.config.js) uygulamanın paket kaynaklarına doğrudan erişmesini, ortak kontrollerin yerel HTML karşılıklarıyla çoğaltılmasını ve UI paketinin demo koduna bağlanmasını denetler.

Ana içerik, yan menüden kalan alanda ortalanır. [Ortak tema](packages/ui/src/styles/theme.css) üst sınırı `--page-max` ile 1440 px olarak belirler. Daha dar ekranlarda içerik kullanılabilir genişliğe uyum sağlar.

Üst çubuktaki **Klasik** ve **Ferah** seçenekleri, demo ile katalog arasında paylaşılır. Ferah görünüm menü ve tablo satırlarını genişletir. Yazı boyutları her iki görünümde de aynıdır. Tercih aynı tarayıcı ve alan adında `localStorage` içindeki `defter-ui-mode` anahtarına kaydedilir. Eski bir görünüm artık desteklenmiyorsa Klasik kullanılır.

[Katalog](apps/demo/src/catalog/Library.tsx) her [ortak bileşen](packages/ui/src/index.ts) için çalışan bir örnek ve kullanım bilgileri içerir. Örneklerdeki kontrolleri deneyin, dar görünümü açın veya sıfırlayın. **Kod** sekmesinden seçili örneğin TSX kodunu kopyalayın. **Özellikler** sekmesi prop adlarını, tipleri ve kullanımını gösterir.

```tsx
import { Button, Card } from '@defter/ui'

export default function Example() {
  return (
    <Card
      title="Tahsilatlar"
      extra={
        <Button icon="printer" onClick={() => window.print()}>
          Yazdır
        </Button>
      }
    >
      Henüz tahsilat yok.
    </Card>
  )
}
```

**Yeni bir ortak bileşen eklerken**

1. Bileşeni `packages/ui/src/components` altında tanımlayın ve `packages/ui/src/index.ts` üzerinden dışa aktarın. Şirket verisini ve iş kurallarını uygulamada tutun.
2. `apps/demo/src/catalog/examples/BilesenAdi.tsx` içinde çalışan bir örnek oluşturun. Bileşenleri `@defter/ui` paketinden içe aktarın.
3. [Katalog kaydına](apps/demo/src/catalog/registry.ts) bileşen adını, grubunu, simgesini, açıklamasını ve özelliklerini ekleyin. Ek örnekleri `apps/demo/src/catalog/variants` içine koyup `variants` eşlemesine kaydedin.
4. `pnpm test` ile örneklerin ve özellik bilgilerinin eksiksiz olduğunu doğrulayın. Vite, canlı önizlemeyi ve kod sekmesini aynı dosyadan üretir.

`DataTable<T>` kayıtları, sütun tanımlarını ve `rowKey` fonksiyonunu parametre olarak alır. Arama, filtreler, sıralama, seçim, sayfalama, verilen kayıtları kopyalama ve CSV indirme bileşenin içindedir. Uygulamanın sütun tercihleri ve kayıt silme işlemi üst katmandan bağlanır. `Table` sabit satırlı raporlarda kullanılır.

### Sidebar

Demo ve katalog, [Frame](packages/ui/src/layouts/Frame.tsx) üzerinden aynı [Sidebar](packages/ui/src/components/Sidebar.tsx) bileşenini kullanır. Sayfa `SidebarProps` ile menü verilerini sağlar. Bileşen şirket verisi okumaz. Mobil açma, kapatma ve odak yönetimini çerçeve üstlenir.

- Önce `items` bağlantıları, sonra `groups` içindeki dolu gruplar görünür. Başlıklar tıklanmaz. Modüller bağlantısı da menüyle birlikte kayar. Durum bilgisi ve isteğe bağlı eylem `footer` alanında kalır.
- Her bağlantının benzersiz bir `href` değeri, etiketi ve simgesi vardır. `activeHref` seçili bağlantıyı vurgular ve `aria-current="page"` ekler. Sayaç verilmemişse alan ayrılmaz, sıfır verilmişse gösterilir.
- [Ortak stiller](packages/ui/src/styles/sidebar.css) iki görünümde de bağlantı metinlerini 12 px, grup başlıklarını 11 px, simgeleri 14 px ve sayaçları 10 px tutar. Aynı bileşenin grup başlığı, satır ve sayaç ölçüleri demo ve katalogda test edilir.

**Modüller → Menü sırası** ekranında **Menüyü gruplandır** seçeneğiyle grup başlıklarını açıp kapatabilirsiniz. **Grup ekle** ile ad verip modülleri seçin. Özet en üstte kalır. Modüller dahil diğer bağlantıların grubunu satırdaki listeden, sırasını oklarla değiştirebilirsiniz. Grup silmek modülleri grupsuz bırakır. **Uygula** düzeni yalnızca etkin şirkete kaydeder. Önceki sürümde kaydedilmiş özel sıralar gruplandırma açılana kadar korunur.

## Dizinler

| Yol                                              | İşlev                                                  |
| ------------------------------------------------ | ------------------------------------------------------ |
| [packages/ui/src](packages/ui/src)               | Ortak kontroller, yerleşimler, kancalar ve stiller     |
| [apps/demo/src/routes](apps/demo/src/routes)     | Sayfalar, yönlendirmeler ve sağlık kontrolü            |
| [apps/demo/src/app](apps/demo/src/app)           | Şirket durumu, genel arama ve menü verileri            |
| [apps/demo/src/catalog](apps/demo/src/catalog)   | Çalışan örnekler ve bileşen belgeleri                  |
| [apps/demo/src/domain](apps/demo/src/domain)     | Örnek veriler, hesaplamalar, doğrulama ve yedek biçimi |
| [apps/demo/src/features](apps/demo/src/features) | Liste, detay, belge, rapor, ayar ve işlem sayfaları    |

## Veri ve kapsam

İlk açılışta tarayıcıda örnek şirket oluşturulur. Kayıtlar `localStorage` içinde `yalcinlar-demo-2541-v1` anahtarında saklanır. Her tarayıcı profili ve alan adı kendi verisini tutar. Sunucuya muhasebe bilgisi gönderilmez. Parola, erişim anahtarı veya gerçek müşteri bilgisi girmeyin. Kullanıcı ve rol ekranları yerel demoya aittir. Banka, kur, portal ve e-posta işlemleri örnek veri ve yerel taslaklarla sınırlıdır.

[Menü tanımı](apps/demo/src/domain/modules.json) içindeki `menuGroups`, Özet'ten sonraki bağlantıların varsayılan gruplarını ve sırasını belirler. Modül seçimi, arama ve yönlendirme aynı kapsamı kullanır. Eski bir şirket veya yedek açıldığında menü daraltılır. Kalan modüllerin sırası ve grup tercihleri korunur. Önceki kayıtlar, bakiyeler ve raporlar için saklanır. Kapsamdan çıkarılan sayfaların eski adresleri Özet'e yönlenir.

Profil menüsünden JSON yedeği indirebilirsiniz. **Yedekten şirket ekle** geçerli bir `yerel-demo-v1` dosyasını yeni şirket olarak açar. **Son işlemi geri al** aynı oturumdaki son kayıt değişikliğini geri alır. **Demoyu sıfırla** onaydan sonra etkin şirkete başlangıç kayıtlarını yükler.

## Doğrulama

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @defter/demo exec playwright install chromium
pnpm test:e2e --workers=2
```

Derleme TypeScript kontrolünü de çalıştırır. Playwright varsayılan olarak üretim çıktısını `127.0.0.1:4180` üzerinde sunar. Kurulu Chromium için `CHROMIUM_PATH`, çalışan bir demo için `BASE_URL` kullanılabilir. Testler ayrı tarayıcı bağlamlarında çalışır. Tek menü, demo ve dokümantasyonun ayrılığı, eski bağlantılar, katalog bütünlüğü, örnek şirketin bilançosu, yedekleme, belge işlemleri, mobil gezinme, CSV, kod kopyalama ve temel ekranların erişilebilirliği denetlenir.

## Coolify

[Dockerfile](Dockerfile) bağımlılıkları pnpm ile kurar ve Turborepo üzerinden derler. Çalışma imajı Node.js 24 üzerinde yalnızca TanStack Start ve Nitro üretim çıktısını kullanır. Kurulum için veritabanı veya gizli anahtar gerekmez.

| Coolify ayarı       | Değer                               |
| ------------------- | ----------------------------------- |
| Depo ve dal         | `alitasofficial/defter-ui` · `main` |
| Build Pack          | `Dockerfile`                        |
| Base Directory      | `/`                                 |
| Dockerfile Location | `/Dockerfile`                       |
| Ports Exposes       | `80`                                |
| Sağlık kontrolü     | `GET /healthz` → `200 ok`           |

Mevcut alan adını koruyun. Tarayıcıdaki demo şirketi ve görünüm tercihi aynı alan adında kullanılabilir. Başlatma komutunu Dockerfile belirler.

```sh
docker build -t defter-ui:main .
docker run --rm -p 127.0.0.1:8080:80 defter-ui:main
```

Inter yazı tipi ve Lucide simgeleri için [lisanslar](apps/demo/public/licenses.txt).
