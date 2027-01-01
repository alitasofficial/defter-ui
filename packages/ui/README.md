# @defter/ui

Muhasebe, finans ve yoğun veri girişi gerektiren uygulamalar için React 19 bileşenleri. Hazır görünüm, Türkçe sayı ve tarih girişleri, tablolar ve temel yerleşimler sunar. Veri kaynağını, yönlendiriciyi veya muhasebe kurallarını belirlemez.

**Durum:** çalışma alanında geliştirilen özel paket. Aşağıdaki komutlar yerel arşiv içindir; bir npm yayını veya açık kaynak lisansı anlamına gelmez.

[Canlı örnekler ve API](https://defter-ui.numerus360.com/docs/) · [Sürüm ve geçiş](CHANGELOG.md) · [Tema ve dil](PROVIDER.md) · [Form kontrolleri](CHOICES.md) · [Finansal değerler](FINANCIAL.md) · [DataTable](DATA-TABLE.md) · [EditableRows](EDITABLE-ROWS.md) · [Üçüncü taraf bildirimleri](THIRD-PARTY-NOTICES.txt)

## Kullanım

React 19 ve React DOM 19 kullanan bir projede yerel arşivi kurun: `pnpm add /tam/yol/defter-ui-2.0.0.tgz`. CSS'i bir kez yükleyin ve görsel kuralları istediğiniz kapsayıcıda etkinleştirin.

```tsx
import { useState } from 'react'
import { Field, MoneyInput } from '@defter/ui'
import '@defter/ui/styles.css'

export function AmountField() {
  const [draft, setDraft] = useState('')
  return (
    <div data-defter-ui="">
      <Field label="Tutar" required hint="Vergi dahil">
        <MoneyInput name="amount" currency="TRY" value={draft} onChange={setDraft} />
      </Field>
    </div>
  )
}
```

`onChange` ilk parametrede kullanıcının metnini iletir. İkinci parametre geçerli sayı veya `null` değeridir. Metni ikinci parametreden yeniden kurmayın: kullanıcı `12,` yazarken virgül kaybolmamalıdır. Yüksek hassasiyette `onDecimalChange` ile `draft.text`, `draft.status` ve `draft.normalized` ayrımını kullanın.

- Varsayılan görünüm **Klasik**. Daha geniş satırlar için `data-defter-ui="wide"` (**Ferah**) kullanın. Her iki yoğunlukta tipografi ve giriş boyları aynıdır.
- Temel bileşenleri `@defter/ui`, isteğe bağlı çerçeveyi `@defter/ui/shell`, sayı ve CSV yardımcılarını `@defter/ui/utils` üzerinden alın. Dahili dosya yolları API değildir.
- JavaScript girişleri ESM'dir. Node'da doğrudan çalıştırdığınız sunucu kodunda CSS'i içe aktarmayın; stili CSS destekli istemci veya uygulama girişinde yükleyin.
- Ayrıntılı [bileşen sözleşmesi](STANDARDS.md) alan kurallarını, görünür sütunların çıktısını, sürüm sınırlarını ve kabul koşullarını açıklar.

## Katkı ve yerel doğrulama

Depo kökünde Node 24 ve depoda sabitlenen pnpm sürümüyle:

```sh
pnpm install --frozen-lockfile
pnpm --filter @defter/ui lint
pnpm --filter @defter/ui typecheck
pnpm --filter @defter/ui test
pnpm --filter @defter/ui exec playwright install chromium
pnpm --filter @defter/ui test:browser
pnpm --filter @defter/ui test:package
```

`test:browser` yalnızca kütüphanenin test sayfasını yerel adreste açar. Varsayılan Chromium'dur. Diğer motorlar kuruluysa `pnpm --filter @defter/ui test:browser --browser=all` da kullanılabilir.

`test:package` arşivi geçici bir dizine kurar; bağımlılıklar için dolu bir pnpm önbelleği gerektirir. Kaynağa özel yol tanımlamadan yukarıdaki örneği iki TypeScript çözümlemesinde denetler, ESM girişlerini Node'da açar ve basit bir sunucu çıktısı üretir. Tarayıcı testinin veya gerçek uygulamadaki devralma kontrolünün yerine geçmez.

## Başka depoda sınamak

Depo kökünden `cd packages/ui` ve `pnpm pack --pack-destination ../../dist` çalıştırın. Çıktı kökteki `dist/` dizinindedir. Bu akışta **pnpm pack** kullanın; başka paketleyicilerin `publishConfig.exports` alanını aynı şekilde işleyeceği varsayılmaz.

Çalışma alanının dört girişi geliştirme için `src` dosyalarını kullanır. `prepack`, `build:package` ile `packages/ui/dist` dizinini yeniden oluşturur. Arşivde aynı dört yol derlenmiş JavaScript, tipler ve CSS'e gider. React ve React DOM tüketiciden gelir. Yeni göreli modül yollarında `.js` uzantısını yazın; TypeScript ilgili `.ts` veya `.tsx` kaynağını bulur, Node da üretilen dosyayı doğrudan yükler.

Arşiv yerel doğrulama içindir. Sürüm ve lisans kararı verilmeden bir kayıt merkezine yüklemeyin.
