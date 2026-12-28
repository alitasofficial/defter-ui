# Defter UI · Mimari

## Ortak görsel kimlik

Defter UI kullanan uygulamalar şimdilik aynı renkleri, tipografiyi ve ölçüleri paylaşır. Klasik ve Ferah, bu kimliğin iki kullanım yoğunluğudur; ayrı marka temaları değildir. Uygulamaya özel görsel kimlik desteğini ileride değerlendireceğiz. Şimdilik [ortak tasarım değişkenlerini](packages/ui/src/styles/tokens.css) kullanın.

## Sorumluluklar

- [UI paketi](packages/ui) ortak React kontrollerini, yerleşimleri ve stilleri sağlar. Bir para alanı Türkçe tutarı doğrulayabilir; tahsilatın hangi faturaya ait olduğunu veya kalan borcu belirlemez.
- [Katalog](apps/demo/src/catalog) aynı paketin çalışan örneklerini ve [ekran düzenlerini](apps/demo/src/catalog/patterns.ts) gösterir. Örnekler demo şirketinin verisine ihtiyaç duymaz. Ekran düzenleri paketten dışa aktarılan sayfalar değildir.
- [Demo](apps/demo/src/features) iş akışlarını bir araya getirir. Şirket verisi ve hesaplamalar [uygulamanın alan katmanında](apps/demo/src/domain), TanStack yönlendirmesi [uygulama tarafında](apps/demo/src/routes) kalır. Böylece başka bir uygulama, kontrolleri kullanmak için demo kodunu taşımak zorunda kalmaz.

## Paket sınırı

Demo ve katalog, bileşenleri kopyalamak veya paket içindeki kaynak dosyalarına bağlanmak yerine [paketin dışa açık girişlerini](packages/ui/package.json) kullanır. [Lint kuralları](eslint.config.js) bu bağımlılık yönünü denetler. Paket bugün çalışma alanında kullanılıyor; başka depolara dağıtım ve sürüm yükseltme yöntemi henüz belirlenmedi.

[Vizyon](VISION.md) · [Tasarım ilkeleri](DESIGN-PRINCIPLES.md) · [Paket kullanımı](README.md#ortak-bileşenler)
