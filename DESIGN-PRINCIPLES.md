# Defter UI · Tasarım ilkeleri

Bir ekranı değerlendirirken önce kullanıcının hangi işi tamamlamak istediğini ve yanlış bir işlemin neye mal olacağını belirleyin. Aşağıdaki ilkeler tasarım kararlarına yön verir. Ekran bazında yerleşimler için [ekran düzenlerine](apps/demo/src/catalog/patterns.ts), ölçüler için [görsel temellere](apps/demo/src/catalog/Foundations.tsx) bakın.

## 1. Yeniden kullanılabilirlik (Reusable)

Önce [katalogdaki çalışan örnekleri](apps/demo/src/catalog/examples) bir araya getirin. Örneğin cari adresi ve fatura satırı açıklaması farklı işler için aynı otomatik büyüyen metin alanını kullanır. Kullanıcı açıkça istemedikçe yeni bileşen veya varyant oluşturmayın. Eksik bir davranışı yerel kopya ya da sayfaya özel stille taklit etmeyin.

## 2. Öngörülebilirlik (Predictable)

Kullanıcı bir eylemin sonucunu ve nereye döneceğini önceden kestirebilmeli. Örneğin faturadan başlatılan tahsilatta **İptal** aynı faturaya dönmeli. Listeye dönüldüğünde arama, filtre, sıralama ve sayfa korunmalı.

## 3. Güvenilirlik (Reliable)

Kullanıcı adına hesap seçmeyin, geçersiz bir tutarı sıfır saymayın veya sessizce yuvarlamayın. Kayıttan önce işlem tutarını, birimini ve etkisini gösterin. Hatalı kayıtta taslağı koruyun; çift gönderim tek bir finansal sonuç doğurmalı.

## 4. Tutarlılık (Consistent)

Aynı iş için aynı terimi, kontrolü ve eylem sırasını kullanın. Tam sayfa form ile modalın farklı [eylem yerleşimlerini](README.md#demo-ekranlarının-tasarım-ilkeleri) kendi bağlamlarında koruyun. Carbon ilkeler için referanstır; görünümü Defter UI'ın tipografisi, ölçüleri ve renkleri belirler.

## 5. Verimlilik (Efficient)

Sık tekrarlanan işlerde gereksiz adımları kaldırın. Örneğin seri girişte **Oluştur ve yeni** seçeneği listeye dönmeyi önler. Yeni formu yalnızca önceki kayıt başarılı olduğunda temizleyin.

## 6. Esneklik (Flexible)

Aynı kişi bazen tek bir bakiyeye bakar, bazen yüzlerce kaydı karşılaştırır. Sütun seçimi, alanların dar ekranda alt alta geçmesi ve Klasik/Ferah yoğunlukları farklı ihtiyaçları karşılar. Görünüm değiştiğinde işlemin anlamı değişmemeli.

## 7. Kademeli gösterim (Progressive Disclosure)

**Bu bilgi kapalıyken kullanıcı işlemi doğru anlayıp güvenle tamamlayabilir mi?** Yanıt hayırsa bilgiyi ana akışta gösterin. Amaç, karşılaştırılan veriyi azaltmak değil, o anda gerekmeyen ayrıntıları geri planda tutmaktır.

- **İlk bakışta:** Ana eylem, o adımda zorunlu alanlar, kararı etkileyen tutarlar ve kaydı engelleyen hatalar görünür olmalı.
- **İsteğe bağlı:** [Satış faturası formunda](apps/demo/src/features/documents/DocumentEditor.tsx) **Açıklama** görünürken **Alt not** ve **İç not** için **Belge notları** açılır. [Açık fatura detayında](apps/demo/src/features/records/RecordDetail.tsx) **Tahsil et** görünür kalır. Silmeye izin veriliyorsa **Sil**, **Diğer işlemler** altında yer alır.
- **Durum değiştiğinde:** Kapalı bir bölümdeki alan zorunlu veya hatalı hâle gelirse bölümü açın ve kullanıcıyı ilgili alana yönlendirin. Bölümü kapatıp açmak girilen veriyi silmemeli.

**Kontrol örneği:** Kısmi tahsilatta kullanıcı, ayrıntıları açmadan ne kadar tahsil edeceğini ve ne kadar kalacağını görebilmeli. Eski hareketlerin tamamı ise gerektiğinde incelenebilir.
