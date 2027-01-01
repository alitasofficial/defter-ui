# Sürüm geçmişi

## 2.0.0

Bu numara kurulabilir arşivin sürümüdür; kayıt merkezine yüklenmiş olduğunu göstermez.

### 1.0.0'dan geçiş

1. **Tarih aralığı:** `<DateRange required ... />` artık iki ucu zorunlu kılar. Yalnız bitiş tarihi zorunluysa `required={{ to: true }}` kullanın. Eski kayıtları değiştirmeyin; açık uçlu aralıkları olan ekranları yeni doğrulamayla sınayın.
2. **Marka:** `Brand` artık kendiliğinden `/defter.svg` istemez. Kendi varlığınızı `logo` ile verin. Başlık ve alternatif metni uygulamanız seçer.
3. **Finans:** metin taslağını saklayın. Güvenilir basamak sayısını aşan değerlerde sayısal geri çağrım yerine `onDecimalChange` ve geçerli `normalized` kullanın. Yarım taslağı sıfır veya yuvarlatılmış sayı olarak kaydetmeyin. [Ayrıntılar](FINANCIAL.md).
4. **Tablo:** eski sütun indisleri desteklenir; yeni kayıtları kararlı `id` ve `columnState` ile saklayın. Eski görünümü özgün sütun tanımıyla bir kez dönüştürün. Basit tabloda düzenlenebilir hücreler varsa `rowKey` verin. [Sunucu, seçim ve çıktı kapsamı](DATA-TABLE.md).
5. **Sekmeler:** panel vermeyen kullanım düğme grubu olarak çalışır. İlişkili sekme ve içerik istiyorsanız öğelere `panel` verin. Dışarıdan rol bazlı seçiciler kullanıyorsanız buna göre güncelleyin.

### Eklenenler

- [DefterProvider ve useDefter](PROVIDER.md): iç içe tema, yoğunluk, dil, iletiler, bileşen varsayılanları. Pencere kapsamı ve odak dönüşü.
- [Seçim ve form](CHOICES.md): RadioGroup, Switch, MultiSelect, FileInput, PasswordInput, Accordion, Progress, VisuallyHidden. Ayrıca Popover, Tooltip, PeriodPicker ve NumberText.
- Aranabilir seçimde sınırlı DOM, uzak sonuç desteği; tam hassasiyetli ondalık metin, ayrı ödeme ve birim fiyat basamakları; ay, çeyrek, yıl ve özel dönemler.
- DataTable için sunucuda sayfalama, filtre, seçim özeti, sütun sabitleme, yeniden boyutlandırma ve isteğe bağlı sanallaştırma. [EditableRows](EDITABLE-ROWS.md) için hücre gezintisi, aralık yapıştırma, sınır ve hata yönetimi.
- [Bağımsız başvuru sitesi](https://defter-ui.numerus360.com/docs/): çalışan örnekler, aynı kaynaktan kod, genel girişlerden özellikler ve birlikte kullanım tarifleri.

**Geri dönüş:** yeni API'leri kullanan tüketici değişikliklerini önce geri alın, önceki paket arşivi ile kilit dosyasını birlikte geri yükleyin. Kaydedilmiş görünüm şemasını sürümleyin. Önceki sürümde yeni sütun kimlikleri veya yüksek hassasiyetli dizgileri sessizce dönüştürmeyin.

## 1.0.0 · yerel temel

İlk bağımsız ESM arşivi, NodeNext bildirimleri, alan odak/değer koruması, finansal zorunluluk ve görünür sütun sınırları.
