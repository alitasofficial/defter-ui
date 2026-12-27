# Defter UI

Yalçınlar ön muhasebe demosunun React 19, TypeScript ve Vite sürümü. Özet, 46 kayıt modülü ve 50 rapor aynı yerel şirket verisini kullanır. Sol menünün altındaki **Komponentler** her görünümde erişilebilir. `Ctrl+K` veya macOS’te `⌘K` ile bir ekranı, belgeyi ya da komponenti arayabilirsiniz.

| Ekran        | Adres                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| Özet         | [Demoyu aç](https://defter-ui-codex.numerus360.com/)                                                    |
| Komponentler | [Tüm örnekler](https://defter-ui-codex.numerus360.com/#komponentler)                                    |
| Button       | [Boyutlar](https://defter-ui-codex.numerus360.com/#komponentler/Button?ornek=ButtonSizes)               |
| DataTable    | [Toplu işlemler](https://defter-ui-codex.numerus360.com/#komponentler/DataTable?ornek=DataTableActions) |
| Card         | [Tablolu kartın kodu](https://defter-ui-codex.numerus360.com/#komponentler/Card/kod?ornek=CardTable)    |

## Geliştirme

Node.js 24 ve npm ile çalıştırın. Kilit dosyası repodadır.

```sh
npm ci
npm run dev
```

Yerel adres [localhost:3000](http://localhost:3000). Sayfa bağlantılarının `#` sonrasındaki kısmı, barındırma yolundan bağımsız çalışır. `/komponentler`, `#koponentler` ve `#components` da kataloğu açar.

## Ortak bileşenler

[Ortak arayüz](src/components/index.ts) 27 bileşen sunar. [Katalog](src/library/Library.tsx) 35 örnek içerir. Örneklerdeki kontrolleri deneyin, dar görünümü açın veya sıfırlayın. **Kod** sekmesinden seçili örneğin TSX kodunu kopyalayın. **Özellikler** sekmesi prop adlarını, tipleri ve kullanımını gösterir.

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

## Dizinler

| Yol                              | İşlev                                                       |
| -------------------------------- | ----------------------------------------------------------- |
| [src/app](src/app)               | Şirket durumu, yönlendirme, genel arama ve menü             |
| [src/components](src/components) | Ortak React bileşenleri                                     |
| [src/library](src/library)       | Canlı örnekler ve özellik belgeleri                         |
| [src/domain](src/domain)         | Örnek veriler, hesaplamalar, doğrulama ve yedek biçimi      |
| [src/records](src/records)       | Listeler, kartlar, detaylar ve hareket dökümleri            |
| [src/documents](src/documents)   | Belge ve satır düzenleme, çek ve senet girişi               |
| [src/operations](src/operations) | Tomruk, stok, sevkiyat, araç, masraf, cari ve çek işlemleri |
| [src/pages](src/pages)           | Özet, modül düzeni, şirket ve kullanıcı ekranları           |
| [src/reports](src/reports)       | Mali tablolar, ekstreler, stok ve portföy raporları         |
| [src/settings](src/settings)     | Ayarlar, tanım formları ve çevrimdışı önizlemeler           |

## Veri ve kapsam

İlk açılışta tarayıcıda örnek şirket oluşturulur. Kayıtlar `localStorage` içinde `yalcinlar-demo-2541-v1` anahtarında saklanır. Her tarayıcı profili ve alan adı kendi verisini tutar. Sunucuya muhasebe bilgisi gönderilmez. Parola, erişim anahtarı veya gerçek müşteri bilgisi girmeyin. Kullanıcı ve rol ekranları yerel demoya aittir. Banka, kur, portal ve e-posta işlemleri örnek veri ve yerel taslaklarla sınırlıdır.

Profil menüsünden JSON yedeği indirebilirsiniz. **Yedekten şirket ekle** geçerli bir `yerel-demo-v1` dosyasını yeni şirket olarak açar. **Son işlemi geri al** aynı oturumdaki son kayıt değişikliğini geri alır. **Demoyu sıfırla** onaydan sonra etkin şirkete başlangıç kayıtlarını yükler.

## Doğrulama

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Derleme TypeScript kontrolünü de çalıştırır. Playwright varsayılan olarak üretim çıktısını `127.0.0.1:4180` üzerinde sunar. Kurulu Chromium için `CHROMIUM_PATH`, çalışan bir demo için `BASE_URL` kullanılabilir. Testler ayrı tarayıcı bağlamlarında çalışır. Katalog bütünlüğü, örnek şirketin bilançosu, yedekleme, belge işlemleri, mobil gezinme, CSV, kod kopyalama ve temel ekranların erişilebilirliği denetlenir.

## Coolify

`alitasofficial/defter-ui` deposunun `codex` dalı kullanılır. [Dockerfile](Dockerfile) çok aşamalı derlemede üretim dosyalarını Nginx’e kopyalar. Uygulama iç ağda `80` portunda dinler. `GET /healthz` başarılı durumda `200 ok` döndürür. [Nginx yapılandırması](nginx.conf) doğrudan sayfa adreslerini, sıkıştırmayı ve sürümlü dosya önbelleğini yönetir. Derleme için gizli anahtar veya veritabanı gerekmez.

```sh
docker build -t defter-ui:codex .
docker run --rm -p 127.0.0.1:8080:80 defter-ui:codex
```

Inter yazı tipi ve Lucide simgeleri için [lisanslar](public/licenses.txt).
