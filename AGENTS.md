# Defter UI · AI çalışma rehberi

Defter UI, ön muhasebe ve operasyon ekranları için bir arayüz kütüphanesi ve tasarım sistemidir. [Demo](apps/demo) çalışan prototiptir; [UI paketi](packages/ui) şirket verisini, muhasebe kurallarını ve uygulamanın yönlendiricisini bilmez.

## Nereden başlamalı?

- Kapsam ve öncelikler için [vizyonu](VISION.md), ortak görsel kimlik ve paket sınırları için [mimariyi](ARCHITECTURE.md) oku. Gerçek iş akışlarıyla arayüzü sına; uygulamaya özgü kararları kütüphane gereksinimi sayma.
- Ekran tasarlarken, değiştirirken veya incelerken [tasarım iş akışını](.agents/skills/defter-ui-design/SKILL.md) izle. Beceri desteği yoksa dosyayı doğrudan oku. İlgili [ekran düzenine](apps/demo/src/catalog/patterns.ts) ve [tasarım ilkelerine](DESIGN-PRINCIPLES.md) bak.
- “Kaldığımız yerden devam” için [devir notunu](DEVIR.md) oku. Tamamlananlar, öneriler ve ertelenen işler farklıdır. Yol haritası başka bir fazı kendiliğinden başlatma talimatı değildir.
- Kullanıcı görüş veya denetim istiyorsa bulguları ve gerekçeni ver. Uygulama istiyorsa ilgili akışı değiştir ve doğrula.

## Tasarım kararları

**Yeniden kullanılabilir.** Kullanıcı açıkça istemedikçe **yeni bileşen veya varyant oluşturma**. Ekran talebi yeni bir kontrol yazma izni değildir. Önce [katalogda](apps/demo/src/catalog/registry.ts) karşılığını ve [çalışan örneğini](apps/demo/src/catalog/examples) bul. Mevcut bileşenleri `@defter/ui` üzerinden birleştir. Yerel bir kopya, ham HTML kontrolü, satır içi stil veya sayfaya özel CSS ile kataloğu aşma. Bir ihtiyaç karşılanamıyorsa mevcut seçeneklerle yapılabileni yap, eksik davranışı açıkça belirt.

**Öngörülebilir.** Önce ekranı sınıflandır: Özet, Liste, Tanım Formu, Finansal İşlem, Detay, Rapor veya Ayar. Bunlar yerleşim kurallarıdır, yeni bileşenler değil. Aynı işi aynı adla ve aynı yerde sun. Tam sayfa formda **Geri** sağ üstte, kayıt eylemleri son kartın dışında sol altta; modalda **İptal** solda, onay sağda. Kaynağa dönerken liste ve sekme bağlamını koru.

**Güvenilir.** Hatalı girişte taslağı kaybetme; değeri sessizce düzeltme, hesap seçme veya yuvarlama. İşlemden önce tutarı, birimi ve bakiye etkisini anlaşılır kıl. Aynı işlem iki kez kaydedilmemeli. Kayıt başarısızsa başarı bildirimi gösterme, formu temizleme. Kaydedilmemiş değişiklikle çıkışta kullanıcıya düzenlemeye dönme imkânı ver.

**Hızlı ve tutarlı.** Kullanıcının en sık yaptığı sonraki işi öne çıkar; aynı bilgiyi tekrar isteme. Carbon bir ilke referansıdır, görsel kaynak Defter UI'dır. Mevcut Türkçe terimleri, Klasik/Ferah görünümlerini, [ölçüleri ve tipografiyi](README.md#kontrol-boyutları-ve-tipografi) koru. Demo ekranlarında çok satırlı giriş için `AutoGrowTextarea` kullan.

**Kademeli gösterim.** İsteğe bağlı ayrıntıları gerektiğinde aç. Ana eylemi, o adımda zorunlu alanları, finansal etkiyi ve kaydı engelleyen hataları gizleme. Sadeleştirmek için sık karşılaştırılan verileri ek tıklamaların arkasına taşıma.

## Doğrulama

[Kurulum](README.md#geliştirme) ve [test komutları](README.md#doğrulama) depo kökünden çalışır. Değişiklikle ilgili kontrolleri seç. UI davranışını yalnızca derleme sonucundan çıkarma; etkilenen akışı ve hata/geri dönüş yollarını sınayıp neyi doğruladığını, neyi sınayamadığını belirt.
