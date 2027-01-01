# Defter UI · Proje devir notu

**29 Aralık 2026 · `main` · Faz 1 tamamlandı. Faz 2 henüz başlamadı.**

Bu not proje durumunu anlatır. Kalıcı [AI çalışma kuralları](AGENTS.md) ve [ekran tasarımı becerisi](.agents/skills/defter-ui-design/SKILL.md) sohbet geçmişi olmadan da kullanılabilir.

**[Tasarım sistemi vizyonu](VISION.md):** Ön muhasebe deneyimi, sade ve veri yoğun kullanım senaryolarını seçmemize yardımcı olur. Bir uygulamanın ürün ve mimari kararları bu kütüphanenin kapsamını belirlemez.

**Katalog kapsamı:** Temeller, bileşenler ve ekran düzenleri. [Ekran düzenlerinde](http://localhost:3000/components/Patterns) Liste, Tanım formu, Finansal işlem, Detay ve Ayar mevcut örneklerle belgelendi. Yeni bileşen veya varyant eklenmedi. Özet ve Raporlar beklemede.

**Tasarım sistemi görüşmesi:** [Yedi ilke](DESIGN-PRINCIPLES.md) ve [mimari sınırlar](ARCHITECTURE.md) belgelendi. Tüm uygulamalarda şimdilik aynı görsel kimlik korunacak. Uygulamaya özel temalar ertelendi. Başarı ölçütleri henüz kararlaştırılmadı.

## Mutabık kaldığımız kararlar

- **Yeniden kullanılabilir:** Kullanıcı açıkça istemedikçe yeni bileşen veya varyant oluşturma. Önce `/components` kataloğuna bak. Ekranları mevcut parçaları bir araya getirerek kur; sayfaya özel CSS ile kontrolleri değiştirme.
- **Öngörülebilir:** Aynı iş aynı yerde, aynı adla ve aynı sonuçla yapılmalı. Yedi ekran tipimiz var: Özet, Liste, Tanım Formu, Finansal İşlem, Detay, Rapor ve Ayar. Bunlar yerleşim kuralları, yedi yeni bileşen değil.
- **Güvenilir:** Kullanıcının girdiği değeri sessizce değiştirme. İşlemin parasal etkisini ve birimini göster. Hatalı kayıtta girişi koru; kullanıcıyı hatayı düzeltebileceği yere yönlendir.
- **Hızlı ve tutarlı:** Sık yapılan işleri az adımda tamamlat. Carbon gibi kurumsal sistemlerin ilkelerini referans al; Defter UI'ın mevcut görsel dilini, Klasik/Ferah yoğunluklarını, tipografisini, ölçülerini ve menü yapısını koru.
- **Esneklik ve kademeli gösterim:** Sade ve veri yoğun kullanımı birlikte destekle. Belge notları gibi isteğe bağlı ayrıntılar kapalı başlayabilir; zorunlu alanlar, finansal etki ve kayıt hataları görünür kalmalı.

Alan ve düğme yerleşimleri için [README'deki ekran kuralları](README.md#demo-ekranlarının-tasarım-ilkeleri) esas alınır.

## Faz 1 · Uygulananlar

- **Liste:** Ürünlerde eski “Toplu güncelle” kaldırıldı; içe aktarma ve satır seçimi korundu. Listeye dönüşte arama, filtreler, sıralama, sayfa ve ilgili sekme aynı oturumda korunuyor. Çek/senet ve mahsup/virman özetleri filtrelenmiş sonuçları kullanıyor.
- **Tanım formu:** Cari, envanter ve banka/kasa bilgileri işlevlerine göre dikey kartlarda. İlişkili kısa alanlar yan yana, dar ekranda alt alta. Demo metin alanlarında adres, not ve açıklama için `AutoGrowTextarea` kullanılıyor.
- **Eylemler:** Tam sayfa formda **Geri** sağ üstte; **Oluştur → Oluştur ve yeni → İptal** son kartın dışında sol altta. Tekrarlı giriş gerekmiyorsa ikinci seçenek yok. Düzenlemede **Güncelle**, ayarlarda **Kaydet**, menü düzeninde **Uygula**. Modalda **İptal** solda, onay sağda.
- **Finansal işlem:** Tarih, para, miktar, kur ve yüzde için katalog kontrolleri kullanılıyor. Türkçe girişte nokta binlik, virgül ondalık ayracı. Faturadan tahsilatta kullanıcı hesabı seçiyor; kısmi tutar korunuyor. Tahsilat ve virman ekranlarında kayıt öncesi etki görülebiliyor.
- **Detay:** Sonraki iş başlıkta öne çıkıyor; örneğin açık faturada **Tahsil et**. Silme gibi işlemler **Diğer işlemler** altında. Vadesi geçen fatura bakiyesinde yalnızca kalan tutar dikkate alınıyor.
- **Geri dönüş ve hata yönetimi:** Tam sayfa formda değişiklikle çıkışta uyarı, hatalı girişte alan mesajı veya kalıcı uyarı, başarıda kısa bildirim var. Faturadan başlatılan tahsilatta **Geri** ve **İptal** kaynak faturaya dönüyor.

**Yeniden tasarımı bekleyenler:** Özet ve Raporlar. Özet başlığından **Yazdır**, rapor başlığından **CSV** ve **Yazdır** kaldırıldı. Özet için açılıp kapatılabilen widget fikri var; tasarım henüz kararlaştırılmadı.

## 29 Aralık · Demo akışlarında düzeltilenler

Bu örnekler [demo uygulamasına](apps/demo) aittir. [UI paketi](packages/ui) tahsilat türüne, faturaya işlenecek tutara veya KDV hassasiyetine karar vermez.

- **Tahsilatlar:** Banka ve kasa hesapları aynı listeden seçilir. İşlem yöntemi ve tahsilat birimi hesaptan, cari bakiyesinin birimi cari kartından gelir. Birimi tanımsız eski hesaplar TRY kabul edilir. Her farklı döviz için işlem kuru bir kez girilir; hesaba giren tutar ve cariye işlenen karşılık ayrı saklanır. Bağlı dövizli fatura kendi kayıt kuruyla kapatılır. Çoğaltmada eski fatura bağlantısı ve faturaya işlenen tutar kopyalanmaz.
- **Çek ve Senetler:** Çek ve senet girişi yalnızca bu modülde yapılır. **Yeni alınan** ekranında cariyi ve varsa satış faturasını seçin. Belge türleri ve toplamı, işlem özetinde ve kayıtta aynıdır. Bağlı tahsilatın detayda görünmesi ikinci kez tahsilat girilmesi gerektiği anlamına gelmez.
- **Kısmi tutar:** Faturayı yeniden seçmek elle girilen tutarı ezmez. Cari değişince eski faturadan gelen otomatik tutar ve açıklama temizlenir; elle yazılanlar korunur. [Akış testleri](apps/demo/tests/transaction-flow.spec.ts)
- **Sayısal giriş:** Yarım bir tutar sıfır sayılmaz. Geçersiz satır düzeltilene kadar ilgili toplamlar gösterilmez ve yevmiyede **Dengele** hatalı girişi değiştirmez. KDV tanımı, ürün, içe aktarma ve fatura en fazla dört ondalık basamak kabul eder. [Finans testleri](apps/demo/tests/financial.spec.ts)
- **Bağlam:** Modüller'de sekme değişimi taslağı korur. Standart raporlarda **Temizle** aramayı ve filtreleri kaldırıp şirket dönemine döner. **Bugün** gibi hazır dönemler İstanbul gününü izler; özel aralık değişmez.

## Faz 2 ve sonrası · Önerilen yol haritası

Aşağıdaki fazlar henüz başlamadı. Faz 2 sonrasındaki başlıklar öneridir; denetim bulgularına göre önceliklendirilir.

- **Faz 2 · Gerçek iş akışı denetimi:** Cari oluştur → satış faturası oluştur → kısmi tahsilat kaydet → faturanın kalanını ve cari hareketlerini karşılaştır. Gereksiz tıklamaları, tekrarlanan girişleri ve bağlam kayıplarını adım, beklenen sonuç ve gözlenen sonuçla not et.
- **Faz 3 · Etkileşim standardı:** İlk odak, Tab sırası, Enter/Escape davranışı, kaydetme kısayolları ve hata sonrası odak. Klavye, fare ve dar ekranı ayrı ayrı kontrol et.
- **Faz 4 · Finansal güvenilirlik:** Biçim ve hassasiyet, işlem öncesi/sonrası bakiyeler, bağlı kayıtların düzenlenmesi ve silinmesi, dönem kilidi, çift gönderim ve mükerrer kayıtları incele.
- **Faz 5 · Katalog uyumu:** Denetimde bulunan farklılıkları katalog örnekleriyle karşılaştır. Mevcut bileşenlerle giderilebilenleri ayır; eksik bileşenleri otomatik olarak üretme.
- **Faz 6 · Özet ve Raporlar:** Bu iki ekranı birlikte yeniden değerlendir. O zamana kadar mevcut ekranları koru.

**Bakiye kontrol örneği:** Açılışı sıfır olan yeni bir cariye KDV dahil 12.000 TL tutarında fatura oluştur. Bankadan 5.000 TL tahsil et. Fatura kalanı ve cariden alacak 7.000 TL olmalı. Ardından **Çek ve Senetler → Yeni alınan** ekranında aynı cariyi ve faturayı seçip 1.000 TL çek veya senet kaydet. Başka hareket yoksa her iki bakiye 6.000 TL'ye inmeli. Belge portföydeyken banka hesabındaki artış hâlâ 5.000 TL olmalı.

## Diğer cihazda devam

Node.js 24 ve `pnpm@11.25.0` kullan. İlk kurulumda [depoyu](https://github.com/alitasofficial/defter-ui) klonla; mevcut temiz kopyada `main` dalına geçip `git pull --ff-only` çalıştır. Ardından depo kökünde:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

[Ana sayfa](http://localhost:3000/) · [Bileşenler](http://localhost:3000/components) · [Showcase](http://localhost:3000/showcase) · [Özet](http://localhost:3000/showcase/ozet) · [Yeni cari](http://localhost:3000/showcase/cariler/new) · [Satış faturaları](http://localhost:3000/showcase/sales-invoices) · [Rehber](http://localhost:3000/docs/)

**GitHub tarayıcı verisini taşımaz.** Demo kayıtları her tarayıcıda ayrı tutulur. Aynı örnek şirket gerekirse eski cihazda profil menüsünden **Yedek indir**, yeni cihazda **Yedekten şirket ekle** kullan. Yedeği repoya ekleme. Oturumdaki filtre ve sekme seçimleri yedekle taşınmaz.

**Doğrulama · 29 Aralık:** Derleme, tip kontrolü, lint, 68 birim testi ve üretim çıktısında 105 Playwright senaryosu geçti. Yukarıdaki bakiye örneği ayrıca Klasik görünümde çekle, Ferah görünümde senetle sınandı. [Komutlar](README.md#doğrulama) · [Finansal işlemler](apps/demo/tests/transaction-flow.spec.ts) · [Tarih filtreleri](apps/demo/tests/datatable.spec.ts) · [Modüller](apps/demo/tests/sidebar.spec.ts) · [Raporlar](apps/demo/tests/reports.spec.ts)

**Yeni oturum için başlangıç mesajı:**

> AGENTS.md ve DEVIR.md'yi oku. Faz 2 için önce cari → satış faturası → kısmi tahsilat → bakiye ve hesap hareketleri akışını kullanıcı gözüyle incele, bulguları önceliklendir. Henüz kodu değiştirme.
