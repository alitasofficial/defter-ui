# Defter UI

[Bağımsız rehber](https://defter-ui.numerus360.com/docs/) · [Kurulum](packages/ui/README.md) · [Sürüm geçişi](packages/ui/CHANGELOG.md) · [Sürüm işlemleri](RELEASING.md)

**[Tasarım sistemi vizyonu](VISION.md)** · **[Mimari ve ortak görsel kimlik](ARCHITECTURE.md)** · **[Tasarım ilkeleri](DESIGN-PRINCIPLES.md)** · **[Kaldığımız yer ve yol haritası](DEVIR.md)**

**AI ile çalışırken:** [Proje kuralları](AGENTS.md) · [Ekran tasarımı ve denetimi](.agents/skills/defter-ui-design/SKILL.md) (`$defter-ui-design`)

Defter UI, ön muhasebe ve operasyon uygulamalarında kullanılmak üzere React 19 ve TypeScript ile geliştirilen bir arayüz kütüphanesidir. [TanStack Start uygulaması](apps/demo), [`@defter/ui`](packages/ui) bileşenlerini hem katalogda hem de örnek iş akışlarında gösterir. Örnek şirket, veriler ve iş kuralları paketin parçası değildir. Depoyu pnpm workspaces ve Turborepo yönetir.

- `/` altında Defter UI ana sayfası açılır. **Bileşenler**, **Showcase** ve **Dokümantasyon** (`/docs/`) buradan erişilebilir.
- `/showcase` mevcut demo sayfalarını ve sık kullanılan formları listeler. Özet için `/showcase/ozet`, yeni satış faturası için `/showcase/sales-invoices/new` adresini açın. Menüde 12 başlık vardır. Özet, Banka ve Nakit Hesapları, Tahsilatlar, Çek ve Senetler, Cariler, Mahsup ve Virman, Satış Faturaları, Envanter Ürünleri, Yevmiye Kayıtları, Raporlar, Ayarlar ve Modüller aynı şirketle çalışır. `Ctrl+K` veya macOS’te `⌘K` ile kayıtları ve ekranları arayabilirsiniz.
- `/components` adresinde tasarım sisteminin tüm bileşenleri tek menüde listelenir. `Ctrl+K` veya `⌘K` ile ad, grup, açıklama veya özellik arayın. `Enter` eşleşen bileşeni açar. Dokümantasyon demo şirket verisini okumaz veya yazmaz.
- `/components/Foundations` adresindeki [Temeller](apps/demo/src/catalog/Foundations.tsx) sayfasında tema ölçülerini karşılaştırın, alan durumlarını deneyin ve değişken adlarına tıklayarak CSS karşılıklarını kopyalayın.
- `/components/Patterns` adresindeki [Ekran düzenleri](apps/demo/src/catalog/patterns.ts) bölümünde ekran türünü seçin. Yerleşim kurallarını inceleyin, ilgili bileşenlere ve çalışan örneğin koduna gidin. Tam akış için **Demoda deneyin** kartındaki bağlantıyı açın. Seçili ekran türünün adresini paylaşabilirsiniz.

| Ekran         | Yerel adres                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------- |
| Ana sayfa     | [Defter UI](http://localhost:3000/)                                                            |
| Showcase      | [Demo sayfaları](http://localhost:3000/showcase)                                               |
| Özet          | [Demoyu aç](http://localhost:3000/showcase/ozet)                                               |
| Bileşenler    | [Tüm örnekler](http://localhost:3000/components)                                               |
| Dokümantasyon | [Bağımsız rehber](http://localhost:3000/docs/)                                                 |
| Sidebar       | [Gruplu yan menü](http://localhost:3000/components/Sidebar)                                    |
| Modüller      | [Menü ayarları](http://localhost:3000/showcase/modules)                                        |
| Button        | [Boyutlar](http://localhost:3000/components/Button?ornek=ButtonSizes)                          |
| Input         | [Alan ve düğme boyutları](http://localhost:3000/components/Input?ornek=InputSizes)             |
| DataTable     | [Toplu işlemler](http://localhost:3000/components/DataTable?ornek=DataTableActions)            |
| Card          | [Tablolu kartın özellikleri](http://localhost:3000/components/Card/ozellikler?ornek=CardTable) |

## Geliştirme

Node.js 24 ve kök `package.json` dosyasında sabitlenen pnpm sürümünü kullanın. Corepack bulunan bir ortamda depoyu şu komutlarla başlatabilirsiniz.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` siteyi 3000 portunda açar. Bağımsız rehber 4174 portunda çalışır ve aynı siteden `/docs/` yoluyla erişilebilir. `pnpm build` iki uygulamayı derler; `pnpm start` ve Docker imajı siteyi rehberle birlikte tek sunucudan sunar.

Yalnız rehber için `pnpm docs`, ana sayfa yerine doğrudan Özet ile başlayan bağımsız demo için `pnpm --filter @defter/demo dev` çalıştırın. Derlemeden sonra aynı uygulamaları ayrı ayrı `pnpm --filter @defter/docs preview` ve `pnpm --filter @defter/demo start` ile açabilirsiniz.

### Sayfalar ve adresler

[Sayfa dosyaları](apps/demo/src/routes) TanStack Router tarafından okunur. Yeni sayfaları bu dizine ekleyin. Geliştirme sunucusu veya Vite derlemesi değişince `routeTree.gen.ts` dosyasını üretir. Tip kontrolünün temiz bir kurulumda da çalışması için üretilen dosyayı ilgili sayfalarla birlikte kaydedin.

- [Site yönlendirmesi](apps/demo/src/site.ts), site modunda (`DEFTER_SITE=1`) aşağıdaki demo yollarını `/showcase` altında sunar. Eski adresler ve yer imleri de çalışır. Katalog ve rehber adresleri değişmez.
- `_demo.tsx` şirket durumunu ve uygulama çerçevesini sağlar. Veriler tarayıcıya ait olduğu için bu dal `ssr: false` kullanır. Listeler, yeni kayıtlar, detaylar ve düzenleme formları ayrıdır. Örneğin `/cariler`, `/cariler/new`, `/cariler/view/cr001` ve `/cariler/edit/cr001` doğrudan açılır.
- Raporlar `/reports/$report`, ayarlar `/settings/$setting` altında yer alır. Modüller sayfası `/modules` adresindedir. Menü sırasını doğrudan `/modules?tab=order` açar. `/tabs-form` ve `/#tabs-form` bu sayfaya yönlenir. Eski yedeklerdeki menü anahtarları korunur.
- Katalog `/components` altında sunucuda oluşturulur. Örneğin `/components/Card/kod?ornek=CardTable` adresi kod sekmesini seçilen örnekle açar. Eski `/#komponentler`, `/#koponentler`, `/#components` ve `/komponentler` bağlantıları da çalışır.
- [Adres yardımcıları](apps/demo/src/domain/navigation.ts) eski kısayolları ve `/#cariler` gibi yer imlerini güncel yollara dönüştürür. Önceden girilen kayıt kimlikleri ve sorgu parametreleri korunur.

## Ortak bileşenler

Görsel referans Defter UI bileşenleridir. Demo ve katalog aynı bileşenleri, aynı ayarlarla aynı görünümü verecek şekilde kullanır. Sayfalar veriyi ve yerleşimi belirler; bileşenlerin iç boşluğunu, yazı tipini, rengini veya kontrol yüksekliğini sayfaya özel CSS ile değiştirmez. **Kullanıcı açıkça istemedikçe yeni bileşen veya varyant oluşturmayın.** İstenen yeni görünümü önce kütüphanede tanımlayıp katalogda gösterin.

| İçe aktarma yolu        | Kullanım                                                                   |
| ----------------------- | -------------------------------------------------------------------------- |
| `@defter/ui`            | Bileşenler, tipler ve görünüm kancaları                                    |
| `@defter/ui/shell`      | Frame, Brand, HeaderSearch, DisplayModeMenu ve NavigationContext           |
| `@defter/ui/styles.css` | Uygulamanın kökünde bir kez yüklenen ortak stiller                         |
| `@defter/ui/utils`      | Türkçe metin normalleştirme, ondalık sayı ayrıştırma, CSV ve dosya indirme |

UI paketi React ve React DOM'u tüketen uygulamadan alır. TanStack bağımlılığı uygulamada kalır. Bağlantılar tek başına normal HTML bağlantıları olarak çalışır. [Kök sayfadaki](apps/demo/src/routes/__root.tsx) `NavigationContext`, uygulama içi tıklamaları TanStack Router'a iletir. [ESLint kuralları](eslint.config.js) uygulamanın paket kaynaklarına doğrudan erişmesini, ortak kontrollerin yerel HTML karşılıklarıyla çoğaltılmasını ve UI paketinin demo koduna bağlanmasını denetler.

### Uygulamaya ekleme

Stilleri bir kez yükleyin ve **`data-defter-ui=""` niteliğini kapsayıcıya ekleyin**. Önceden yalnızca CSS'i içe aktaran uygulamalarda da bu adım gerekir. Tüm sayfayı Defter UI yönetiyorsa niteliği demo gibi `<html>` üzerinde, yalnızca bir bölümünü yönetiyorsa o bölümün kapsayıcısında kullanın. Bu sayede dışarıdaki bağlantılar, form alanları ve aynı adlı sınıflar Defter UI stillerini almaz. Paket, açılır menü ve pencere portallarını kendisi kapsar.

```tsx
import '@defter/ui/styles.css'
import { MoneyInput } from '@defter/ui'
import { useState } from 'react'

export default function Payment() {
  const [draft, setDraft] = useState('')
  return (
    <div data-defter-ui="">
      <MoneyInput label="Tahsilat tutarı" value={draft} onChange={setDraft} min={0} required />
    </div>
  )
}
```

Yerleşim için `#root` veya bir yönlendirici gerekmez. `Frame` kullanıldığında ana içerik, yan menüden kalan alanda ortalanır. [Tasarım değişkenleri](packages/ui/src/styles/tokens.css) üst sınırı `--page-max` ile 1440 px olarak belirler. Daha dar ekranlarda içerik kullanılabilir genişliğe uyum sağlar.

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

**Kullanıcı açıkça yeni bir ortak bileşen istediğinde**

1. Bileşeni `packages/ui/src/components` altında tanımlayın ve `packages/ui/src/index.ts` üzerinden dışa aktarın. Şirket verisini ve iş kurallarını uygulamada tutun.
2. `apps/demo/src/catalog/examples/BilesenAdi.tsx` içinde çalışan bir örnek oluşturun. Bileşenleri `@defter/ui` paketinden içe aktarın.
3. [Katalog kaydına](apps/demo/src/catalog/registry.ts) bileşen adını, grubunu, simgesini, açıklamasını ve özelliklerini ekleyin. Ek örnekleri `apps/demo/src/catalog/variants` içine koyup `variants` eşlemesine kaydedin.
4. `pnpm test` ile örneklerin ve özellik bilgilerinin eksiksiz olduğunu doğrulayın. Vite, canlı önizlemeyi ve kod sekmesini aynı dosyadan üretir.

[`DataTable<T>`](apps/demo/src/catalog/examples/DataTable.tsx) kayıtları, sütun tanımlarını ve `rowKey` fonksiyonunu alır. `Table` sabit satırlı raporlarda kullanılır.

- **Sayfalama:** Varsayılan sayfa boyutu 25'tir. Alt çubuktan 25, 50, 100 veya Tümü (`'all'`) seçilebilir. Boyut değişince ilk sayfa açılır. Tümü, arama ve filtrelerle eşleşen kayıtları gösterir.
- **Satır seçimi:** Varsayılan olarak kapalıdır. `selectable` kutuları doğrudan, `selectable="toggle"` ise **Satır seç** düğmesiyle gösterir. Seçim sayfalar arasında korunur. CSV, yazdırma ve toplamlar seçim varsa seçilen satırları, yoksa filtrelenmiş sonuçların tamamını kullanır.
- **Tarih:** `date` satırdan YYYY-AA-GG biçiminde tarih döndürdüğünde [tarih menüsü](apps/demo/src/catalog/examples/DateRangePicker.tsx) kullanılabilir. `dateLabel` filtrelenen tarihi adlandırır. Son 7 ve 30 gün bugünü, bu hafta pazartesiden pazara tüm günleri, bu ay takvim ayının tamamını kapsar. Özel aralıkta iki sınır da dahildir.
- **Gün değişimi:** Hazır dönemler gün değiştiğinde yenilenir, özel aralık sabit kalır. `DataTable` ve `DateRangePicker` varsayılan olarak tarayıcının yerel gününü kullanır. Uygulamanın takvimi farklıysa `getToday` ile güncel tarihi YYYY-AA-GG biçiminde döndüren bir fonksiyon verin.

**Sütunlar** penceresinde sütunları sürükleyerek veya oklarla taşıyın, görünmesini istediklerinizi işaretleyin ve **Uygula**’ya basın. Kopyalama, CSV ve yazdırma aynı sırayı kullanır. **Sırayı sıfırla** görünürlüğü değiştirmeden tanım sırasına döner.

Başlangıç için `initialHiddenColumns` ve `initialColumnOrder` kullanın. [Sütun düzeni örneğindeki](apps/demo/src/catalog/variants/DataTableColumns.tsx) gibi `hiddenColumns`, `columnOrder` ve `onColumnLayoutChange` ile iki tercihi birlikte yönetebilirsiniz. `hidden` ve `order` her zaman özgün `columns` dizisinin indisleridir. Yalnızca görünürlüğü dışarıdan yönetmek için `hiddenColumns` ve `onHiddenChange` verin.

### Kontrol boyutları ve tipografi

`Button`, `LinkButton`, `Input`, `Select`, `SearchInput`, `Combobox` ve `DateRange` aynı `ControlSize` tipini kullanır. `size="small"` yüksekliği 24 px, `size="default"` 27 px, `size="large"` 36 px yapar. Boyut belirtilmezse `default` kullanılır. [Boyut örneğinde](apps/demo/src/catalog/variants/InputSizes.tsx) aynı satırdaki alan, seçim kutusu ve düğmeye aynı `size` değeri verilir.

[Alan genişliği](apps/demo/src/catalog/variants/InputWidths.tsx) yükseklikten bağımsızdır. Tarih ve referans için `fieldWidth="small"` (200 px), cari adı için `fieldWidth="medium"` (416 px) kullanın. Orta genişlik, aralarında 16 px bulunan iki küçük alanla hizalanır. Alanlar dar ekranda küçülür. Genişlik belirtilmezse mevcut yerleşim belirleyicidir. `Grid variant="wrap"` sığmayan alanları bir sonraki satıra taşır.

`Input`, `SearchInput` ve `Select` sayısal `size` değerini de kabul eder. Örneğin `size={12}` piksel yüksekliği değildir; değer doğrudan HTML öğesinin `size` niteliğine aktarılır. Satır içinde kullanılan `link` ve `plain` düğmeleri, yalnızca açıkça `size` verilirse kontrol yüksekliğini alır.

Demo ekranlarındaki tüm çok satırlı girişler için [AutoGrowTextarea](apps/demo/src/catalog/examples/AutoGrowTextarea.tsx) kullanın. Tek satırda aynı boyutları kullanır. Enter ile veya metin genişliğe sığmadığında büyür, silindikçe küçülür. Fatura kalemleri gibi satır içi kullanım için varsayılanı `full={false}` değeridir. Katalogdaki `Textarea` örneği paketin elle boyutlandırılabilen seçeneğini gösterir; demo ekranlarının standardı değildir.

Yazı tipi Inter’dir. Yazı boyutu/satır yüksekliği çiftleri **11/16**, **12/18**, **14/20**, **16/22** ve **18/24** px’tir. Kullanılan yazı ağırlıkları 400, 500, 600 ve 700’dür.

Boşluklar 4, 8, 12, 16, 24 ve 32 px; köşeler 4 ve 8 px; simgeler 14, 16 ve 20 px’tir. Renk, kenar ve gölgeler için sabit değerleri tekrarlamak yerine örneğin `var(--color-danger)`, `var(--border)` ve `var(--shadow-menu)` kullanın. Uygulamanın görünüm kancasını kullanmadan tek bir alanı Ferah yapmak için kapsayıcıya `data-defter-ui="wide"` verin.

### Demo ekranlarının tasarım ilkeleri

[Yedi tasarım ilkesi](DESIGN-PRINCIPLES.md) hangi bilginin görünür kalacağı ve hangi ayrıntıların gerektiğinde açılacağı gibi kararları açıklar. Aşağıdaki düzenler yeni bileşenler değil, katalogdaki parçaların birlikte kullanım kurallarıdır.

| Ekran                                                                 | Yerleşim ve davranış                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Liste](apps/demo/src/features/records/Register.tsx)                  | Sayfa başlığında birincil **Yeni …** eylemi, tabloda arama, filtreler ve sütun tercihleri bulunur. Toplamlar filtrelenmiş sonuçları kapsar. Seçime bağlı işlem ancak seçim varsa görünür. Detaydan dönüşte arama, sıralama, sayfa ve sekme korunur.          |
| [Tanım formu](apps/demo/src/features/records/SimpleForm.tsx)          | Alanları işlevlerine göre kartlara ayırın. Kart içindeki akış yukarıdan aşağıdır. Yalnız ilişkili iki kısa alanı yan yana yerleştirin. İki küçük alan ve aralarındaki boşluk bir orta alana eşittir. Dar ekranda önce kartlar, sonra alanlar alt alta geçer. |
| [Finansal işlem](apps/demo/src/features/documents/DocumentEditor.tsx) | Belge bilgileri → taraflar ve kalemler → toplam veya bakiye etkisi → kayıt. Tutarın birimini gösterin. Kullanıcının yazdığı kısmi tutarı fatura seçimiyle ezmeyin. Hesap bilinmiyorsa ilk hesabı seçmeyin.                                                   |
| [Detay](apps/demo/src/features/records/RecordDetail.tsx)              | Başlıkta kaydı tanımlayın. En olası sonraki işi öne alın: örneğin açık faturada **Tahsil et**. Sık kullanılmayan veya yıkıcı eylemleri **Diğer işlemler** altında toplayın. Özetin ardından bilgileri ve bağlı hareketleri gösterin.                         |
| [Ayar](apps/demo/src/features/settings/Settings.tsx)                  | Değişikliğin kapsamını belirtin. Kalıcı ayar için **Kaydet**, menü taslağı için **Uygula** kullanın. Aynı taslağın sekmeleri arasında geçmek kayıt yapmaz.                                                                                                   |

**Eylemlerin yeri.** Tam sayfa formda **Geri** başlığın sağındadır. Tüm formu etkileyen eylemler son kartın dışında, sol altta `Stack variant="actions"` içinde yer alır: **Oluştur** → gerekiyorsa **Oluştur ve yeni** → **İptal**. Düzenlemede **Güncelle** → **İptal** kullanın. Kartın alt bölümünü yalnız kartın içeriğine ait bilgiler ve işlemler için ayırın. Modalda **İptal** solda, onay sağdadır.

**Güvenli veri girişi.** Adres, açıklama ve not için `AutoGrowTextarea` kullanın. Alan hatasını ilgili kontrolün altında, kaydı engelleyen iş kuralını kalıcı `Alert` ile, başarıyı `Toast` ile bildirin. Tüm formu temizlemeden önce kaydı doğrulayın. Geri ve İptal aynı kaynağa döner; örneğin faturadan başlatılan tahsilatta hedef o faturadır. Kaydedilmemiş değişikliklerle ayrılırken güvenli seçenek düzenlemeye dönmektir.

### Formlar ve işlemler

- [InputGroup](apps/demo/src/catalog/examples/InputGroup.tsx) ile ön eki veya birimi değere katmadan aynı çerçevede gösterin: `<InputGroup suffix="kg"><Input label="Ağırlık" /></InputGroup>`. Etiketi, hatayı ve boyutu içteki alana verin. `QuantityInput` için `unit`, `MoneyInput` için `currencyDisplay="code"` aynı görünümü doğrudan sağlar. Hesaplanan tutarlar için `readOnly` yeterlidir.
- [Fatura satırı örneğinde](apps/demo/src/catalog/variants/InputGroupInvoice.tsx) `stretch` açıkken gruplar ve KDV seçimi, açıklama alanıyla birlikte uzar. Varsayılan durumda alanlar seçilen boyutta kalır.
- [Finans alanlarında](packages/ui/src/components/financial.tsx) `DecimalInput`, `MoneyInput`, `QuantityInput` ve `PercentageInput` düzenlenmekte olan metni korur. `onChange(metin, sayı)` ikinci değer olarak boş, eksik veya geçersiz girişte `null` verir. Nokta binlik, virgül ondalık ayırıcıdır: `1.234` bin iki yüz otuz dört, `1,234` ise üç ondalıklı bir sayıdır. Fazla basamaklar sessizce yuvarlanmaz. Gösterim için `AmountText` kullanın.
- `DateInput`, `onChange(metin, iso)` ile geçerli tarihi `YYYY-MM-DD`, diğer girişleri `null` olarak bildirir. Örneğin `310127`, alandan çıkınca `31.01.2027` görünür.
- `Field` ile tek bir kontrolün etiket, ipucu ve hata metnini bağlayın. `Combobox` içinde arama yapmak varsayılan olarak seçimi değiştirmez. Oklarla gezinin, Enter ile seçin veya Escape ile önceki seçime dönün. Liste dışı KDV oranı gibi girişleri kabul etmek için `allowCustomValue` kullanın. Bu durumda yazılan değer anında iletilir, Escape önceki değeri geri getirir.
- [EditableRows](packages/ui/src/components/EditableRows.tsx) için satır sırasından bağımsız, benzersiz bir `rowKey` sağlayın. `Ctrl/⌘ + Enter` satır ekler. `Alt + ↑/↓` aynı sütundaki alana geçer; seçim kutularının kendi kısayollarını devralmaz.
- [Operasyon bileşenleri](packages/ui/src/components/operations.tsx): filtreler için `FilterBar`, alan yanındaki eylem için `FieldWithAction`, alternatif işlemler için `SplitButton`, yükleme için `Skeleton` kullanın. `FormDialog` ve `ConfirmDialog` kontrollüdür; başarılı işlemden sonra pencereyi çağıran taraf kapatır. Onay penceresinde ilk odak Vazgeç düğmesindedir.
- [Drawer](packages/ui/src/components/Drawer.tsx) 820 px ve altında alttan, daha geniş ekranlarda varsayılan olarak sağdan açılır. [Soldan açmak](apps/demo/src/catalog/variants/DrawerLeft.tsx) için `side="left"`, her genişlikte alttan açmak için `side="bottom"` kullanın. Başlığı sürüklemek, dışarı tıklamak, Esc ve kapat düğmesi `onClose` çağırır. [Filtre örneğinde](apps/demo/src/catalog/examples/Drawer.tsx) olduğu gibi `open` değerini çağıran bileşende yönetin.

### Sidebar

Demo ve katalog, [Frame](packages/ui/src/layouts/Frame.tsx) üzerinden aynı [Sidebar](packages/ui/src/components/Sidebar.tsx) bileşenini kullanır. Sayfa `SidebarProps` ile menü verilerini sağlar. Bileşen şirket verisi okumaz. Mobil açma, kapatma ve odak yönetimini çerçeve üstlenir.

- Önce `items` bağlantıları, sonra `groups` içindeki dolu gruplar görünür. Başlıklar tıklanmaz. Modüller bağlantısı da menüyle birlikte kayar. Durum bilgisi ve isteğe bağlı eylem `footer` alanında kalır.
- Her bağlantının benzersiz bir `href` değeri, etiketi ve simgesi vardır. `activeHref` seçili bağlantıyı vurgular ve `aria-current="page"` ekler. Sayaç verilmemişse alan ayrılmaz, sıfır verilmişse gösterilir.
- [Ortak stiller](packages/ui/src/styles/sidebar.css) iki görünümde de bağlantı metinleri için 12/18 px, grup başlıkları ve sayaçlar için 11/16 px kullanır. Simgeler 14 px’tir. Aynı bileşenin grup başlığı, satır ve sayaç ölçüleri demo ve katalogda test edilir.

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

İlk demo ekranı açıldığında tarayıcıda örnek şirket oluşturulur. Ana sayfa, Showcase dizini, katalog ve rehber şirketi başlatmaz. Kayıtlar `localStorage` içinde `yalcinlar-demo-2541-v1` anahtarında saklanır. Her tarayıcı profili ve alan adı kendi verisini tutar. Sunucuya muhasebe bilgisi gönderilmez. Parola, erişim anahtarı veya gerçek müşteri bilgisi girmeyin. Kullanıcı ve rol ekranları yerel demoya aittir. Banka, kur, portal ve e-posta işlemleri örnek veri ve yerel taslaklarla sınırlıdır.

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
pnpm test:site
pnpm --filter @defter/ui test:browser
pnpm --filter @defter/ui test:package
pnpm --filter @defter/docs test:browser
```

Derleme TypeScript kontrolünü de çalıştırır. Playwright, bağımsız demoyu `127.0.0.1:4180`, ana sayfa ve Showcase akışlarını `127.0.0.1:4181` üzerinde sınar. Kurulu Chromium için `CHROMIUM_PATH`, çalışan bir demo için `BASE_URL`, çalışan bir site için `SITE_URL` kullanılabilir. Testler ayrı tarayıcı bağlamlarında çalışır. Tek menü, demo ve dokümantasyonun ayrılığı, eski bağlantılar, katalog bütünlüğü, örnek şirketin bilançosu, yedekleme, belge işlemleri, mobil gezinme, CSV, kod kopyalama ve temel ekranların erişilebilirliği denetlenir.

## Coolify

[Dockerfile](Dockerfile) bağımlılıkları kilit dosyasıyla kurar ve rehberi derledikten sonra statik varlıklarını Nitro çıktısına ekler. Çalışma imajı Node.js 24 üzerinde yalnızca TanStack Start ve Nitro üretim çıktısını kullanır. Kurulum için veritabanı veya gizli anahtar gerekmez.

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
