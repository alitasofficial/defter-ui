# Defter UI · Bileşen sözleşmesi

Amaç, yoğun veri girişinde kullanıcının yazdığını kaybetmeden işlemin sonucunu öngörebilmesidir. Bu belge tek bir tüketicinin ekranlarından bağımsızdır. **Bugünkü davranış**, yeni bir bileşenin **kabul koşulları** ve **sonraki tasarım kararları** ayrı tutulur.

## 1. Sınır ve bağımlılık yönü

Tek React paketi, tek tasarım dili. Kaynağı kopyalamak veya her uygulamada çatallamak yerine aynı sürümü dört genel girişinden kullanın:

- `@defter/ui`: kontroller, yerleşimler, türler ve kancalar.
- `@defter/ui/shell`: isteğe bağlı uygulama çerçevesi ve gezinme bağlamı.
- `@defter/ui/utils`: örneğin `parseDecimal`, `norm`, `csvText`. Dosya indirme yalnızca tarayıcıda, kullanıcı eylemiyle çalıştırılır.
- `@defter/ui/styles.css`: ortak CSS ve yerel yazı tipleri. Uygulama girişinde bir kez yüklenir.

Bağımlılık yönü: **tüketici → genel girişler → bileşik kontroller → temel kontroller ve saf yardımcılar**. Stiller anlamsal değişkenleri kullanır. Bu ayrım ayrı npm paketleri gerektirmez. Bileşenler yönlendiriciye, şirket verisine, belirli bir sunucuya veya uygulamanın sorgu önbelleğine bağlanmaz.

| Kütüphanede kalır                                            | Tüketicide kalır                                               |
| ------------------------------------------------------------ | -------------------------------------------------------------- |
| Türkçe sayı metni, basamak sınırı, birim, hata bağlantısı    | Kesin parasal değer, vergi, kur, yuvarlama politikası, yevmiye |
| Satır kimliğini kullanma, seçimi ve çıktı kapsamını gösterme | Hangi satır ve sütunların istemciye ulaşabileceği              |
| Tarihin takvimde varlığı, alt ve üst sınır                   | İşletmenin işlem günü, dönem kilidi                            |
| Yükleniyor, hata, iptal, onay ve odak durumları              | İstek, yetki, tekrar gönderim denetimi, başarılı kayıt kararı  |

Birleşim yeterliyse yeni bir bileşen açmayın. İşletme terimini kaldırınca anlamı kalmayan bir kontrol, genellikle uygulamaya ait bir bileşimdir. Yeni bir genel API için karşılanamayan davranışı, alternatif bileşimi, klavye akışını ve hata örneğini yazın.

## 2. Tasarım dili

- Varsayılan `data-defter-ui=""` (Klasik), yerel Ferah kapsamı `data-defter-ui="wide"`. Bir renk teması değil, yoğunluk seçimi. Kapsam dışındaki doğal kontrollerin stilini değiştirmeyin.
- Gezinme satırı 30 / 36 px, tablo hücresinin dikey dolgusu 8 / 12 px. Uzun veya çok satırlı içerikte satır yüksekliği sabit değildir. Metin ve alan yüksekliği yoğunluğa göre değişmez.
- `size` yükseklik içindir: `small` 24, `default` 27, `large` 36 px. Sayısal `size` desteklenen doğal kontrollerin HTML anlamını korur. `fieldWidth` bağımsızdır: `small` 200, `medium` 416 px; dar kapsayıcıya sığmalıdır.
- Inter, tarayıcı kökü 16 px iken başlık / gövde / açıklama için sırasıyla 18/24, 12/18, 11/16 px. Değerler `rem` ile ölçeklenir. Rakamlar karşılaştırıldığında eş genişlikli rakamlar ve sağ hizalama kullanın.
- Yeni stilde sabit renk, gölge veya aralık kopyalamayın. Örneğin `--color-surface`, `--color-danger`, `--space-2`, `--control-default` ve `--shadow-focus` kullanın. Hata sadece renk değildir: metin, denetimle ilişki ve klavye erişimi gerekir.

**Kapsam:** [DefterProvider](PROVIDER.md) tema, yoğunluk, yerel biçim ve varsayılanları ayrı yönetir. Yerel kapsam portallara taşınır. Sağlayıcı içindeki `useDisplayMode` bu kapsamı izler; sağlayıcı dışındaki eski kullanım `body` ve tarayıcı tercihini paylaşır. Açık veya koyu yüzeyler için anlamsal renk çiftlerinin kontrastını birlikte sınayın.

## 3. Alanlar ve durum

**Tek etiket, tek ana kontrol.** Etiket, yardım ve hatayı ya kontrolün üstünde ya da `Field` üzerinde tanımlayın. Birleşik alanda `id` gerekiyorsa `Field` üzerine verin. Ana kontrol aynı kimliği devralır. Tek ve doğrudan yerleştirilen denetimin kendi `id` değeri de kullanılabilir. Arada bir yerleşim varsa ortak kimliği `Field` üzerinde belirtin; iki farklı `id` vermeyin. Ayrı bir kontrol kendi etiketi ve kimliğini alır. Birim ve yardımcı eylemler ana denetimin kimliğini çoğaltmamalıdır.

- Hata, ipucu veya zorunluluk değişirken aynı denetimi, taslağı, odağı ve seçimi koruyun. Denetimi hata metniyle anahtarlamayın. Dış açıklamaları ve birimi `aria-describedby` ile birlikte koruyun. Aynı alanda hata, ipucundan önce gelir.
- `required` yalnız yıldız değildir; doğal form doğrulamasına iletilmelidir. `disabled` ve `readOnly` eşdeğer değildir. İlki form verisine katılmaz, ikincisi değeri gönderir. İstemci doğrulaması sunucu doğrulamasının yerine geçmez.
- Doğal `Input`, `Select` ve `Textarea` olay iletir. Kontrollü kullanımda `value` ve `onChange`, kontrolsüz kullanımda `defaultValue` kullanın. Aynı yaşam süresi içinde kip değiştirmeyin. Yeni API'lerde genel durum için tek sahip, kontrollü kullanımda tüketiciden gelen değer önceliklidir.
- Finansal alanlarda `value` metindir; `onChange(text, parsed)` ile taslağı olduğu gibi saklayın. Boş, yarım ve geçersiz değerler için ikinci parametre `null` olabilir. Bu üç durumu ayırmak için ilk parametreye de bakın. `0` geçerli bir değerdir. Sayısal sonuç, kesin ondalık defter değeri değildir.
- Örneğin iki basamakta `1.234,50` → `1234.5`, `12,` → `null`, `1,234` → `null`. `currency` etiketi değiştirmek, hassasiyeti otomatik değiştirmez. `DateInput` ikinci değer olarak takvim tarihini `YYYY-MM-DD` veya `null` verir; geçerli kısa giriş odak çıkışında biçimlenebilir.
- Yeni girişler doğal `name`, `id`, erişilebilir ad ve odaklanabilir öğeye `ref` desteğini açıkça belirtir. Finansal girişler de odaklanabilir gerçek denetime referans verir. Kesin değer için [ondalık taslak sözleşmesini](FINANCIAL.md) kullanın.

## 4. Liste ve yoğun veri

Sabit içerikte `Table`, arama / seçim / çıktı gereken listede `DataTable`, düzenlenen satırlarda `EditableRows` kullanın. Satır için sıralama değişse de değişmeyen bir anahtar sağlayın. Satır numarası, kimlik değildir.

[DataTable](DATA-TABLE.md) yeni düzenler için kararlı sütun kimlikleri ve `columnState` kullanır. Eski `initialHiddenColumns` ve `hiddenColumns` özgün indislerle çalışır. Kontrollü değişimi geri beslemek ve sürümlü tercihleri saklamak tüketiciye aittir. Sunucu kipinde yalnızca yüklenen veriyi toplar ve dışa aktarırız; tüm kayıtların toplamını sunucu hesaplar. [EditableRows](EDITABLE-ROWS.md) aralık yapıştırırken tüm değişikliği kabul eder veya mevcut satırları korur.

Görünen sütunların sırası tablo, kopya, CSV ve yazdırmada aynı olmalıdır. Tüm sütunlar gizliyse sonuç **tüm sütunlar değil, görünür sütun yok** durumudur. Satır verisi ve çıktı eylemleri açılmamalıdır. Önceki seçim temizlenir. Düzenlenebilir bir tabloda **Sütunlar** ile görünürlüğü geri getirin; kontrollü ve salt okunur bir tabloda görünürlüğü yalnız tüketici değiştirebilir. Görünürlük yetkilendirme değildir: gizlenen sütunlar hâlâ bellekte bulunabilir, arama veya sıralamayı etkileyebilir. Yetkisiz veriyi pakete hiç iletmeyin.

## 5. Değişiklik kabulü

Her değişiklikte ilgili satırı doğrulayın; kapsam dışında kalan ortamlar için destek sözü vermeyin.

1. **API:** mevcut genel girişten örnek, TypeScript denetimi, varsayılan ve istisna. Belgelenmiş bir adı, olay tipini, varsayılan birimi veya kullanıcı verisinin anlamını değiştirmek uyumluluk kararı gerektirir.
2. **Etkileşim:** fare ve klavye, ilk hata → düzeltme → yeniden deneme, odak, zorunluluk, devre dışı / salt okunur. Açılır yüzeylerde Escape ve açan denetime dönüş. Yardımcı teknoloji denetimi otomatik testin yerine geçmez; tersi de geçerli.
3. **Görsel:** iki yoğunluk, dar ve geniş kapsayıcı, uzun Türkçe etiket, büyütülmüş yazı, taşma ve odak halkası. Masaüstü tablosunun kontrollü yatay kayması sayfanın taşması değildir.
4. **Veri:** sıfır, boş, yarım, hatalı, fazla basamaklı ve negatif giriş. Listelerde boş sonuç, tek görünür sütun, hiç görünür sütun olmaması, seçim ve üç çıktı kanalı.
5. **Dağıtım:** kaynak testlerinden ayrı olarak gerçek arşivi çalışma alanı dışında kurun. Girişler, tipler, stiller, yazı tipleri, Node ESM, istemci, sunucuda render ve tarayıcıda devralmayı ayrı kontrol edin.
6. **Sürüm:** geriye uyumlu hata düzeltmesi ile yeni özelliği ayırın. Kırıcı değişiklik için eski ve yeni kullanım, veri etkisi, geçiş adımı ve geri dönüş yolu gerekir. Lisans, üçüncü taraf hakları, paket adı ve yayın yetkisi açıkça kararlaştırılmadan dağıtım yapmayın.
