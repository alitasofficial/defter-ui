# @defter/ui sürüm süreci

**Git gönderimi, site dağıtımı ve npm yayını farklı işlemlerdir.** `main` dalına göndermek npm'de sürüm oluşturmaz. Docker imajı uygulamayı ve statik rehberi sunar. Paket numarası `packages/ui/package.json` dosyasından okunur; demo ve rehberin kendi sürümleri bundan bağımsızdır.

## Aday hazırlama

1. Genel API, kullanıcı verisi, erişilebilir adlar ve stil kapsamı değişikliklerini [sözleşmeye](packages/ui/STANDARDS.md) göre sınıflandırın. Kırıcı değişiklikler için ana, geriye uyumlu eklemeler için ikincil, hata düzeltmeleri için yama sürümünü artırın. [Geçiş ve geri dönüş adımlarını](packages/ui/CHANGELOG.md) tüketiciler için güncelleyin.
2. Kasıtlı bir API değişikliğinde `pnpm --filter @defter/ui snapshot:api` ile arşivdeki dışa aktarımları, tip adlarını ve simge anahtarlarını kaydedin; `packages/ui/public-api.json` farkını inceleyin. Bu kayıt imza uyumluluğu denetiminin yerine geçmez. Node 24 ve kökteki pnpm ile temiz kurulum yapın. [Kontroller](.github/workflows/checks.yml) çekme isteklerinde ve `main` gönderimlerinde salt okunur depo izniyle çalışır. Üç tarayıcı, rehber ve uygulama testleri çalışmadan aday seçmeyin.
3. Actions → **Defter UI checks** → **Run workflow** ile sınanan sürümün `defter-ui-package` arşivini ve `SHA512SUMS` dosyasını üretin. Bunlar yedi günlük iş akışı çıktılarıdır; GitHub Release veya npm yayını değildir. Yerel eşdeğeri:

```sh
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm test
pnpm --filter @defter/ui test:package
pnpm --filter @defter/ui test:api
pnpm build
pnpm --filter @defter/ui exec playwright install chromium firefox webkit
pnpm --filter @defter/ui test:browser --browser=all --workers=1
pnpm --filter @defter/docs test:browser
pnpm test:e2e --workers=2
mkdir -p dist
pnpm --filter @defter/ui pack --pack-destination "$PWD/dist"
version=$(node -p "require('./packages/ui/package.json').version")
cd dist
sha512sum "defter-ui-$version.tgz" > SHA512SUMS
sha512sum --check SHA512SUMS
tar -tzf "defter-ui-$version.tgz"
```

4. Yalnızca `dist`, paket üst bilgisi, belgeler, hak bildirimleri ve varsa lisans dağıtılır. Dört genel giriş derlenmiş dosyalara gitmelidir. React ve React DOM tüketiciye aittir. Arşivi monorepo dışında gerçek bir tüketicide kurun. İstemci, sunucu ve devralmayı; font isteklerini, portal odağını ve CSV/baskı kapsamını sınayın.
5. [Üçüncü taraf hakları](packages/ui/THIRD-PARTY-NOTICES.txt) Inter (OFL), Lucide (ISC) ve Feather (MIT) için korunur. Kodun lisansı demo, şirket/marka adı, logo ve diğer depolar için hak devretmez. Depoya erişim tek başına yeniden dağıtım izni değildir.

## npm için ayrı kapı

- Paket adı ve `@defter` kapsamının doğru npm organizasyonu tarafından kontrol edildiğini doğrulayın. Yayın yetkisi ve kodun açık lisansı onaylanmadan devam etmeyin. İlk kaydı açmak, paket üzerinde yetkili bir yayıncının işlemidir. Token, parola veya geçici kodu repoya koymayın.
- İlk yayın gerekiyorsa yetkili sahibi, **aynı doğrulanmış .tgz** üzerinde npm'in etkileşimli giriş ve iki adımlı doğrulamasını kullanır. Çalışma alanı dizinini doğrudan npm ile paketlemeyin: derlenmiş `exports` alanlarını pnpm hazırlıyor.
- Sonraki sürümler için [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) yapılandırmasında GitHub sahibi `alitasofficial`, depo `defter-ui`, iş akışı `publish.yml`, ortam `npm` olmalıdır. GitHub'da bu ortamı yalnızca `main` ve yetkili onaylayanlarla sınırlandırın. npm CLI 11.5.1 veya üstü gerekir. Sürekli erişim anahtarı kullanılmaz.
- **Publish Defter UI to npm** yalnızca elle tetiklenir. Tam sürüm numarasını girin. Yayın kutusu boşsa sadece kontroller ve arşiv üretimi çalışır. İşaretlenirse yalnızca ana depodaki `main` için test edilen arşivin bütünlüğü, adı, sürümü, MIT metni, üçüncü taraf bildirimleri, giriş noktası ve `private: false` doğrulanır. Yetkili adım kodu yeniden derlemez; aynı arşivi OIDC ve köken kanıtıyla yayınlar. Bir koşul tutmazsa npm'e yüklemeden durur.
- Sonucu kayıt merkezinde sürüm ve `dist.integrity` ile doğrulayın. Temiz bir React projesinde tam sürümü sabitleyip tüketici testlerini çalıştırın. Ağ hatasında yeniden denemeden önce kaydı kontrol edin. Aynı sürüm numarası ikinci kez kullanılamaz.

**Geri dönüş:** tüketiciyi son doğrulanmış sürüme ve kilit dosyasına döndürün. Sorunlu bir genel sürümü sessizce değiştirmek yerine yeni sürüm çıkarın; gerektiğinde kullanımdan kaldırma duyurusunu ayrıca onaylatın. Uygulama dağıtımının geri alınması paket kaydını değiştirmez.
