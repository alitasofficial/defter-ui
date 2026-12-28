# Defter UI · Tasarım sistemi vizyonu

**Ön muhasebe ve operasyon ekranlarını aynı parçalarla, öngörülebilir ve güvenilir biçimde kurmak.** İlk kullanım alanı Defter360'ın yeniden inşası. Tasarıma yön veren, bu ürünü kullanırken edinilen ön muhasebe deneyimidir. Tek bir uygulamanın özellikleri, iş kuralları ve teknik kararları kütüphanenin gereksinimleri değildir.

## Hangi problemi çözüyoruz?

Her ekranda para girişi, hata bildirimi veya kayıt eylemi başka türlü çalışırsa kullanıcı aynı işi tekrar öğrenmek zorunda kalır. Ekranı geliştiren kişinin de aynı kararları her seferinde baştan vermesi gerekir. Defter UI ortak parçaların yanı sıra bunların hangi durumda, hangi sırayla ve neden bir araya getirileceğini gösterir.

## Katalogda üç katman

- **Temeller (Foundations)** — [Görsel dil](apps/demo/src/catalog/Foundations.tsx): renk, tipografi, ölçü, boşluk ve kontrol durumları.
- **Bileşenler (Components)** — [Ortak kütüphane](packages/ui) ve [çalışan örnekleri](apps/demo/src/catalog/examples): tek bir kontrolün görevi, özellikleri ve kullanımı.
- **Ekran düzenleri (Patterns)** — [Birlikte kullanım rehberleri](apps/demo/src/catalog/patterns.ts): amaç, yerleşim, davranış, ilgili bileşenler ve örnek iş akışı. Bunlar hazır sayfa bileşenleri veya yeni varyantlar değil.

[Katalog](apps/demo/src/catalog) örnekleri demo şirketinden bağımsız çalışır. [Demo](apps/demo) bu parçaların gerçekçi iş akışlarında birlikte sınandığı prototiptir. Örneğin para girişinin Türkçe biçimi ve hatalı bir değerin nasıl gösterileceği ortak arayüz davranışıdır. Hangi faturanın tahsil edilebileceği ve bakiyenin nasıl hesaplanacağı uygulamaya aittir.

## Sade ve veri yoğun kullanım

Aynı kişi bir anda yalnızca kalan bakiyeyi görmek, başka bir anda onlarca hareketi karşılaştırmak isteyebilir. İlk işi yapmak için ayrıntıları tek tek toplamak, ikinci işi yapmak için de sürekli ekran değiştirmek zorunda kalmamalı. Bu iki ihtiyacı aynı tasarım diliyle karşılamak istiyoruz.

## Uzun vadede

Aynı temeli başka ticari uygulamalarda da kullanabilmek istiyoruz. Varsayımsal ihtiyaçlar için yeni kontroller eklemek yerine gerçek iş akışlarındaki tekrarları ve tutarsızlıkları inceleyelim. Başarıyı nasıl ölçeceğimiz henüz kesinleşmedi.

[Çalışma kuralları](AGENTS.md) · [Tasarım ilkeleri](DESIGN-PRINCIPLES.md) · [Tamamlanan işler ve yol haritası](DEVIR.md)
