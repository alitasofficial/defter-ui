# Defter UI

Yalçınlar ön muhasebe demosu ve bileşen dokümantasyonu React 19, TypeScript ve Vite ile geliştirilir. İki alanın ayrı girişleri, menüleri ve aramaları vardır.

- `/` altında UI demosu açılır. Menüde 12 başlık vardır. Özet, Banka ve Nakit Hesapları, Tahsilatlar, Çek ve Senetler, Cariler, Mahsup ve Virman, Satış Faturaları, Envanter Ürünleri, Yevmiye Kayıtları, Raporlar, Ayarlar ve Modüller aynı şirketle çalışır. `Ctrl+K` veya macOS’te `⌘K` ile kayıtları ve ekranları arayabilirsiniz.
- `/components` adresinde tasarım sisteminin tüm bileşenleri tek menüde listelenir. `Ctrl+K` veya `⌘K` ile ad, grup, açıklama veya özellik arayın. `Enter` eşleşen bileşeni açar. Dokümantasyon demo şirket verisini okumaz veya yazmaz.

| Ekran        | Adres                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Özet         | [Demoyu aç](https://defter-ui-codex.numerus360.com/)                                                            |
| Komponentler | [Tüm örnekler](https://defter-ui-codex.numerus360.com/components)                                               |
| Sidebar      | [Gruplu yan menü](https://defter-ui-codex.numerus360.com/components/Sidebar)                                    |
| Modüller     | [Menü ayarları](https://defter-ui-codex.numerus360.com/#tabs-form)                                              |
| Button       | [Boyutlar](https://defter-ui-codex.numerus360.com/components/Button?ornek=ButtonSizes)                          |
| DataTable    | [Toplu işlemler](https://defter-ui-codex.numerus360.com/components/DataTable?ornek=DataTableActions)            |
| Card         | [Tablolu kartın özellikleri](https://defter-ui-codex.numerus360.com/components/Card/ozellikler?ornek=CardTable) |

## Geliştirme

Node.js 24 ve npm ile çalıştırın. Kilit dosyası repodadır.

```sh
npm ci
npm run dev
```

Yerelde [demoyu](http://localhost:3000/) veya [dokümantasyonu](http://localhost:3000/components) açın. Demo bağlantıları `/#cariler` biçimindedir. Dokümantasyon bağlantılarında bileşen, sekme ve örnek seçimi URL’de saklanır. Eski `/#komponentler`, `/#koponentler`, `/#components` ve `/komponentler` adresleri seçimi koruyarak `/components` altına yönlenir.

## Ortak bileşenler

Görsel referans demodur. Her iki giriş de `src/layout` altındaki çerçeveyi, arama alanını ve görünüm seçiciyi kullanır. Ortak kontrolleri `src/components` içinde, stillerini `src/styles` içinde düzenleyin. Kataloğa özgü örnek yerleşimi ve kod gösterimi `src/library/library.css` içindedir.

Ana içerik, yan menüden kalan alanda ortalanır. [Ortak tema](src/styles/theme.css) üst sınırı `--page-max` ile 1440 px olarak belirler. Daha dar ekranlarda içerik kullanılabilir genişliğe uyum sağlar.

Üst çubuktaki **Klasik** ve **Ferah** seçenekleri, demo ile katalog arasında paylaşılır. Ferah görünüm menü ve tablo satırlarını genişletir. Yazı boyutları her iki görünümde de aynıdır. Tercih aynı tarayıcı ve alan adında `localStorage` içindeki `defter-ui-mode` anahtarına kaydedilir. Eski bir görünüm artık desteklenmiyorsa Klasik kullanılır.

[Ortak arayüz](src/components/index.ts) 28 bileşen sunar. [Katalog](src/library/Library.tsx) 37 örnek içerir. Örneklerdeki kontrolleri deneyin, dar görünümü açın veya sıfırlayın. **Kod** sekmesinden seçili örneğin TSX kodunu kopyalayın. **Özellikler** sekmesi prop adlarını, tipleri ve kullanımını gösterir.

```tsx
import { Button, Card } from './components'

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

1. Bileşeni `src/components` altında tanımlayın ve `index.ts` üzerinden dışa aktarın. Şirket veya sayfa durumunu üst bileşende tutun.
2. `src/library/examples/BilesenAdi.tsx` dosyasında çalışır bir varsayılan örnek oluşturun. Bileşenleri `../../components` üzerinden içe aktarın.
3. [Katalog kaydına](src/library/registry.ts) bileşen adını, grubunu, simgesini, açıklamasını ve prop bilgilerini ekleyin. İsteğe bağlı ek örnekleri `src/library/variants` içine koyup `variants` eşlemesine kaydedin.
4. `npm test` ile her ortak bileşenin örneğini ve belgelerini doğrulayın. Vite, canlı önizlemeyi ve kod sekmesini aynı dosyadan üretir. Kopyalanan örneklerin import yolu `src/Example.tsx` için uyarlanır.

`DataTable<T>` kayıtları, sütun tanımlarını ve `rowKey` fonksiyonunu parametre olarak alır. Arama, filtreler, sıralama, seçim, sayfalama, verilen kayıtları kopyalama ve CSV indirme bileşenin içindedir. Uygulamanın sütun tercihleri ve kayıt silme işlemi üst katmandan bağlanır. `Table` sabit satırlı raporlarda kullanılır.

### Sidebar

Demo ve katalog, [Frame](src/layout/Frame.tsx) üzerinden aynı [Sidebar](src/components/Sidebar.tsx) bileşenini kullanır. Sayfa `SidebarProps` ile menü verilerini sağlar. Bileşen şirket verisi okumaz. Mobil açma, kapatma ve odak yönetimini çerçeve üstlenir.

- Önce `items` bağlantıları, sonra `groups` içindeki dolu gruplar görünür. Başlıklar tıklanmaz. Modüller bağlantısı da menüyle birlikte kayar. Durum bilgisi ve isteğe bağlı eylem `footer` alanında kalır.
- Her bağlantının benzersiz bir `href` değeri, etiketi ve simgesi vardır. `activeHref` seçili bağlantıyı vurgular ve `aria-current="page"` ekler. Sayaç verilmemişse alan ayrılmaz, sıfır verilmişse gösterilir.
- [Ortak stiller](src/styles/sidebar.css) iki görünümde de bağlantı metinlerini 12 px, grup başlıklarını 11 px, simgeleri 14 px ve sayaçları 10 px tutar. Aynı bileşenin grup başlığı, satır ve sayaç ölçüleri demo ve katalogda test edilir.

**Modüller → Menü sırası** ekranında **Menüyü gruplandır** seçeneğiyle grup başlıklarını açıp kapatabilirsiniz. **Grup ekle** ile ad verip modülleri seçin. Özet en üstte kalır. Modüller dahil diğer bağlantıların grubunu satırdaki listeden, sırasını oklarla değiştirebilirsiniz. Grup silmek modülleri grupsuz bırakır. **Uygula** düzeni yalnızca etkin şirkete kaydeder. Önceki sürümde kaydedilmiş özel sıralar gruplandırma açılana kadar korunur.

## Dizinler

| Yol                              | İşlev                                                     |
| -------------------------------- | --------------------------------------------------------- |
| [src/layout](src/layout)         | Her iki girişte kullanılan üst çubuk ve mobil menü düzeni |
| [src/app](src/app)               | Şirket durumu, yönlendirme, genel arama ve menü           |
| [src/components](src/components) | Ortak React bileşenleri                                   |
| [src/library](src/library)       | Canlı örnekler ve özellik belgeleri                       |
| [src/domain](src/domain)         | Örnek veriler, hesaplamalar, doğrulama ve yedek biçimi    |
| [src/records](src/records)       | Listeler, kartlar, detaylar ve hareket dökümleri          |
| [src/documents](src/documents)   | Belge ve satır düzenleme, çek ve senet girişi             |
| [src/operations](src/operations) | Çek, senet, mahsup ve virman işlemleri                    |
| [src/pages](src/pages)           | Özet, modül düzeni, şirket ve kullanıcı ekranları         |
| [src/reports](src/reports)       | Mali tablolar, ekstreler, stok ve portföy raporları       |
| [src/settings](src/settings)     | Ayarlar, tanım formları ve çevrimdışı önizlemeler         |

## Veri ve kapsam

İlk açılışta tarayıcıda örnek şirket oluşturulur. Kayıtlar `localStorage` içinde `yalcinlar-demo-2541-v1` anahtarında saklanır. Her tarayıcı profili ve alan adı kendi verisini tutar. Sunucuya muhasebe bilgisi gönderilmez. Parola, erişim anahtarı veya gerçek müşteri bilgisi girmeyin. Kullanıcı ve rol ekranları yerel demoya aittir. Banka, kur, portal ve e-posta işlemleri örnek veri ve yerel taslaklarla sınırlıdır.

[Menü tanımı](src/domain/modules.json) içindeki `menuGroups`, Özet'ten sonraki bağlantıların varsayılan gruplarını ve sırasını belirler. Modül seçimi, arama ve yönlendirme aynı kapsamı kullanır. Eski bir şirket veya yedek açıldığında menü daraltılır. Kalan modüllerin sırası ve grup tercihleri korunur. Önceki kayıtlar, bakiyeler ve raporlar için saklanır. Kapsamdan çıkarılan sayfaların eski adresleri Özet'e yönlenir.

Profil menüsünden JSON yedeği indirebilirsiniz. **Yedekten şirket ekle** geçerli bir `yerel-demo-v1` dosyasını yeni şirket olarak açar. **Son işlemi geri al** aynı oturumdaki son kayıt değişikliğini geri alır. **Demoyu sıfırla** onaydan sonra etkin şirkete başlangıç kayıtlarını yükler.

## Doğrulama

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Derleme TypeScript kontrolünü de çalıştırır. Playwright varsayılan olarak üretim çıktısını `127.0.0.1:4180` üzerinde sunar. Kurulu Chromium için `CHROMIUM_PATH`, çalışan bir demo için `BASE_URL` kullanılabilir. Testler ayrı tarayıcı bağlamlarında çalışır. Tek menü, demo ve dokümantasyonun ayrılığı, eski bağlantılar, katalog bütünlüğü, örnek şirketin bilançosu, yedekleme, belge işlemleri, mobil gezinme, CSV, kod kopyalama ve temel ekranların erişilebilirliği denetlenir.

## Coolify

`alitasofficial/defter-ui` deposunun `codex` dalı kullanılır. [Dockerfile](Dockerfile) çok aşamalı derlemede üretim dosyalarını Nginx’e kopyalar. Uygulama iç ağda `80` portunda dinler. `GET /healthz` başarılı durumda `200 ok` döndürür. [Nginx yapılandırması](nginx.conf) doğrudan sayfa adreslerini, sıkıştırmayı ve sürümlü dosya önbelleğini yönetir. Derleme için gizli anahtar veya veritabanı gerekmez.

```sh
docker build -t defter-ui:codex .
docker run --rm -p 127.0.0.1:8080:80 defter-ui:codex
```

Inter yazı tipi ve Lucide simgeleri için [lisanslar](public/licenses.txt).
