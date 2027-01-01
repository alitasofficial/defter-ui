# Defter UI · Mimari

[Bileşen sözleşmesi](packages/ui/STANDARDS.md) kütüphanenin genel API, tasarım, form, tablo ve doğrulama kurallarını bir araya getirir.

## Ortak görsel kimlik

[Ortak değişkenler](packages/ui/src/styles/tokens.css) varsayılan görsel kimliği verir. Klasik ve Ferah iki ayrı yoğunluktur. [DefterProvider](packages/ui/PROVIDER.md) marka teması, yoğunluk, dil ve kontrol varsayılanlarını yerel olarak birleştirir. Uygulamalar marka uyarlamalarını bileşenlerin iç yapısını değiştirmeden yapar.

## Sorumluluklar

- [UI paketi](packages/ui) ortak React kontrollerini, yerleşimleri ve stilleri sağlar. Bir para alanı Türkçe tutarı doğrulayabilir; tahsilatın hangi faturaya ait olduğunu veya kalan borcu belirlemez.
- [Ana sayfa](apps/demo/src/routes/landing.tsx) ve [Showcase](apps/demo/src/routes/showcase.tsx) rehberin mevcut stillerini kullanır. Bu iki sayfa şirket verisini yüklemez. [Yönlendirici](apps/demo/src/site.ts) site modunda özgün demo sayfalarını `/showcase/…` altında açar; bağımsız demo, iç yolları ve aynı tarayıcıdaki kayıtları korur.
- [Bağımsız rehber](apps/docs) genel API başvurusunu TypeScript bildirimlerinden üretir. Gösterilen kod ile çalışan örnek aynı TSX dosyasıdır. Rehber demo yönlendiricisini, iş kurallarını veya veri dosyalarını kullanmaz. Eski katalog her genel kontrol için ayrı, küçük bir örnek içerir.
- [Katalog](apps/demo/src/catalog) aynı paketin çalışan örneklerini ve [ekran düzenlerini](apps/demo/src/catalog/patterns.ts) gösterir. Örnekler demo şirketinin verisine ihtiyaç duymaz. Ekran düzenleri paketten dışa aktarılan sayfalar değildir.
- [Demo](apps/demo/src/features) iş akışlarını bir araya getirir. Şirket verisi ve hesaplamalar [uygulamanın alan katmanında](apps/demo/src/domain), TanStack yönlendirmesi [uygulama tarafında](apps/demo/src/routes) kalır. Böylece başka bir uygulama, kontrolleri kullanmak için demo kodunu taşımak zorunda kalmaz.

## Paket sınırı

Demo ve katalog, bileşenleri kopyalamak veya paket içindeki kaynak dosyalarına bağlanmak yerine [paketin dışa açık girişlerini](packages/ui/package.json) kullanır. [Lint kuralları](eslint.config.js) bu bağımlılık yönünü denetler. Paket geliştirme sırasında kaynaktan, [yerel pnpm arşivinde](packages/ui/README.md#başka-depoda-sınamak) derlenmiş ESM ve tip dosyalarından yüklenir. İki durumda da tüketici aynı dört yolu kullanır. Açık yayın, lisans ve sürüm takvimi ayrı kararlardır.

[Vizyon](VISION.md) · [Tasarım ilkeleri](DESIGN-PRINCIPLES.md) · [Paket kullanımı](README.md#ortak-bileşenler)
