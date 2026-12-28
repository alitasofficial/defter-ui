---
name: defter-ui-design
description: Defter UI demosunda liste, form, finansal işlem, detay ve ayar ekranlarını tasarlarken, uygularken veya UX açısından incelerken kullan. Ekranı katalog örnekleriyle eşleştirir ve kullanıcı akışını doğrulamaya yönlendirir.
---

# Defter UI ekranını tasarla veya denetle

[Proje kurallarını](../../../AGENTS.md) ve [ekran türleri tablosunu](../../../README.md#demo-ekranlarının-tasarım-ilkeleri) esas al. Mevcut faz veya ertelenen işler söz konusuysa [devir notuna](../../../DEVIR.md) bak.

## 1. Ekranı değil, kullanıcının işini başlangıç noktası al

Kullanıcı nereden geldi, hangi kaydı etkiliyor, en olası sonraki iş ne, vazgeçerse nereye dönmeli? Önce [ekran düzenleri](../../../apps/demo/src/catalog/patterns.ts) içindeki ilgili rehbere, ardından mevcut ekrana ve testine bak. Katalogda bu rehberleri `/components/Patterns` adresinden açabilirsin. Örneğin cari bilgilerini değiştirmek **tanım formu**, aynı cariden tahsilat almak **finansal işlem**dir. İkisi de alan içerir, fakat ikincisinde hesap ve bakiye etkisi kararın parçasıdır.

- **Tasarım görüşü:** Yerleşimi, birincil eylemi ve gerekçesini açıkla. Örnek görselden iş ihtiyacını çıkar; başka ürünün stilini kopyalama.
- **Denetim:** Mevcut akışı değiştirmeden izle. Her bulguda adım → beklenen → gözlenen → kullanıcıya etkisi → öneri ver. Finansal hata veya veri kaybını görsel tutarsızlıktan önce ele al. Denemediğin davranışı gözlem diye sunma.
- **Uygulama:** İstenen akışla sınırlı kal. Doğru davranışı gösteren en yakın örneği kullan; kullanıcı açıkça istemedikçe yeni bileşen veya varyant üretme.

[Kademeli gösterimi](../../../DESIGN-PRINCIPLES.md#7-kademeli-gösterim-progressive-disclosure) değerlendir: İsteğe bağlı bölümler kapalıyken ana iş, finansal etki ve varsa engelleyici hata anlaşılabiliyor mu? Bölümü kapatıp açınca giriş korunuyor mu? Hatalı alana klavyeyle ulaşılabiliyor mu?

## 2. İşe uygun katalog parçalarını seç

[Örneklerden](../../../apps/demo/src/catalog/examples) ve [varyantlardan](../../../apps/demo/src/catalog/variants) gerçek özellik adlarını doğrula. Canlı katalog `/components` altında. Bir kontrol eksikse benzer işi gören mevcut birleşimi ve aradaki farkı belirt; sayfaya özel kopya yazma.

- **Liste ve detay:** Kayıtlar için `DataTable`, statik rapor için `Table`. Filtrelenmiş liste özeti ile seçili satırlara uygulanan işlemi ayır. Detayda bir sonraki iş öne çıksın; örneğin açık faturada **Tahsil et**. Silme gibi seyrek veya yıkıcı eylemleri **Diğer işlemler** altında tut.
- **Tanım:** İşlevsel `Card` grupları içinde dikey akış kur. Örneğin cari adını orta genişlikte, kod ve kısa adı iki küçük alan olarak `Grid variant="wrap"` içinde göster. Tüm alanları tek yatay sıraya yayma. Adres ve not için `AutoGrowTextarea` kullan.
- **Finansal işlem:** Belge bilgileri → taraflar ve kalemler → toplam veya bakiye etkisi → kayıt. [Finans kontrollerinden](../../../apps/demo/src/catalog/financial.ts) tarih, tutar, miktar, oran ve kur için uygun olanı seç. `1.234,50` girişini Türkçe biçimiyle koru; geçersiz veya yarım girişi sıfır sayma. Tahsilatta ilk hesabı kendin seçme, kullanıcı kısmi tutar girdiyse faturayı yeniden seçtiğinde bu tutarı ezme.
- **Form sonu ve ayarlar:** Tam sayfa formda `Stack variant="actions"` içinde **Oluştur → gerekiyorsa Oluştur ve yeni → İptal**. Düzenlemede **Güncelle**, kalıcı ayarda **Kaydet**, menü taslağında **Uygula**. Alan hatasını kontrole bağla; kaydı engelleyen iş kuralı için kalıcı `Alert`, başarı için `Toast` kullan.

## 3. Akışın sonucunu doğrula

Uygulamada değişen davranışa uygun [testleri](../../../apps/demo/tests) seç veya mevcut senaryoyu genişlet. Örnekler:

- [Tanım formu](../../../apps/demo/tests/definition-forms.spec.ts): geniş ve dar ekranda alan sırası, klavyeyle ilk hataya erişim, çok satırlı alanın büyüyüp küçülmesi, yalnız başarıdan sonra temizleme.
- [Liste ve detay](../../../apps/demo/tests/list-detail.spec.ts): filtrele → detay aç → geri dön. Arama, filtre, sıralama, sayfa, sekme ve toplamı karşılaştır.
- [İşlem](../../../apps/demo/tests/transaction-flow.spec.ts) ve [çıkış](../../../apps/demo/tests/navigation-guard.spec.ts): hesapsız veya hatalı girişte kayıt oluşmamalı. Vazgeçilen çıkış taslağı korumalı; onaylanan çıkış kaynağa dönmeli. Başarıda belge, cari ve hesap hareketini birlikte kontrol et; aynı etkiyi iki kez yazma.

[Doğrulama komutlarını](../../../README.md#doğrulama) kullan. Örneğin üretim çıktısıyla tahsilat ve geri dönüş testi için depo kökünde `pnpm build` ardından `pnpm test:e2e transaction-flow.spec.ts navigation-guard.spec.ts` çalıştır. Yalnızca görüş isteniyorsa uygulama veya test değişikliği yapma.
