# Finansal giriş ve gösterim

**Kullanıcının yazdığı metni saklayın.** Yerel taslak, kayıpsız ondalık metin ve JavaScript sayısı farklı değerlerdir. Alanlar metni doğrular; kur, vergi, bakiye, yuvarlama veya kayıt kararı vermez.

## Kayıpsız giriş

```tsx
import { useState } from 'react'
import { AmountText, DefterProvider, Field, MoneyInput, NumberText } from '@defter/ui'
import { parseDecimalDraft } from '@defter/ui/utils'

export function UnitPrice() {
  const [draft, setDraft] = useState(() => parseDecimalDraft(''))
  return (
    <DefterProvider locale="tr-TR" defaults={{ MoneyInput: { currency: 'TRY' } }}>
      <Field id="price" label="Birim fiyat" hint="En çok 6 ondalık basamak" required>
        <MoneyInput
          name="price"
          usage="unitPrice"
          value={draft.text}
          onDecimalChange={setDraft}
          negativeDisplay="parentheses"
        />
      </Field>
      <NumberText value={draft.normalized} />
      <AmountText value={draft.normalized} usage="unitPrice" negativeDisplay="parentheses" />
    </DefterProvider>
  )
}
```

Uygulama girişinde `@defter/ui/styles.css` dosyasını bir kez yükleyin. Sağlayıcı olmadan da Türkçe varsayılanlar geçerlidir.

`DecimalInput`, `QuantityInput`, `PercentageInput` ve `MoneyInput` aynı `onDecimalChange(draft)` sözleşmesini kullanır. `draft.text` her zaman özgün taslaktır. `parseDecimalDraft(text, options)` aynı ayrımı React dışında yapar:

| Durum             | Türkçe örnek, `precision: 2`  | `normalized`     |
| ----------------- | ----------------------------- | ---------------- |
| `empty`           | `""`                          | `null`           |
| `incomplete`      | `-`, `12,`, `1.23`            | `null`           |
| `invalid`         | `1.2,3`, `1e5`, yalnız boşluk | `null`           |
| `tooManyDecimals` | `1,234`, `1,200`              | `null`           |
| `valid`           | `+001.234,50`                 | `"1234.50"`      |
| `valid`           | `0`, `-0,00`                  | `"0"`, `"-0.00"` |

Yalnız `valid` sonucunda gönderilebilir ondalık metin vardır. Binlik ayırıcı, artı ve baştaki gereksiz sıfırlar kaldırılır; eksi işareti ve kesirdeki tüm sıfırlar korunur. `invalid` sonucunun `reason` alanı `syntax`, `negative`, `min`, `max` veya `configuration` olabilir. Metin sınırları yerel değil, **noktalı ve gruplamasızdır**: `min="0.00000001"`. Sınır karşılaştırması sayıya dönüşmeden yapılır.

### Eski API ve kayıt

- `onChange(text, parsed)` korunur. İkinci değer geçerli sayı ya da `null` olur. `parseDecimal(text, precision, locale)` eski yardımcıdır; sayı veremediğinde `NaN` döndürür. Bunlar kesin defter değeri değildir.
- `onDecimalChange` tek başına ya da `onChange` ile kullanılabilir. Örneğin `9007199254740993,05` için yalnız sayı kanalında form geçersizdir. Kesin kanal etkinse alan geçerlidir, `parsed` yine `null`, `normalized` ise `"9007199254740993.05"` olur. Metni hiçbir zaman `parsed` değerinden yeniden kurmayın.
- `FormData` alanın görünen metnini taşır. Kesin kayıt için `draft.normalized` kullanın; boş veya hatalı girdiyi sıfıra çevirmeyin. İş kurallarını ve sunucu doğrulamasını ayrıca uygulayın.
- Olaylar metin değişiminde gelir. Para birimi, sınır veya hassasiyet değişirse alan taslağı silmeden yeniden doğrular. Kayıt öncesi bu ayarları ve taslağın **kaynak dilini** kullanın.

### Dil değiştiğinde

`DateInput` ve tüm ondalık alanlar, aynı bileşende `value` değişmedikçe taslağı ilk okunduğu dilde doğrular. Örneğin `tr-TR` ile girilen `11.02.2024` ve `1,234` (üç kesir basamağıyla), `en-US` seçilip Tab ile çıkıldığında da `2024-02-11` ve `1.234` anlamını korur. Dil değişimi tek başına bir değişiklik olayı üretmez; geçersiz metin de yeni dille kendiliğinden geçerli olmaz.

Sonraki düzenleme veya uygulamanın ilettiği farklı bir `value`, o anki dilde okunur. `FormData` içindeki metni güncel dille yeniden yorumlamayın. Kayıt için ISO günü ve `draft.normalized` değerini saklayın; alanı yeniden oluşturacaksanız taslağın dilini de koruyun.

## Hassasiyet ve işaret

- `precision` **en çok** kaç kesir basamağı girileceğini belirtir (0–100). Varsayılan: `DecimalInput` ve `PercentageInput` için sağlayıcıdaki `defaults.DecimalInput.decimals` veya 2; `QuantityInput` için 6.
- `MoneyInput` için açık `precision`, ardından bileşendeki `currencyDecimals[currency]` önceliklidir. Bunlar yoksa `usage="unitPrice"` için 6; `usage="payment"` (varsayılan) için sırasıyla `defaults.MoneyInput.currencyDecimals[currency]`, `defaults.MoneyInput.decimals` veya 2 kullanılır. Örneğin `defaults={{ MoneyInput: { currencyDecimals: { JPY: 0, KWD: 3 } } }}`. Bir para biriminin kodunu değiştirmek tek başına bir basamak kuralı yüklemez.
- Negatif giriş varsayılan olarak serbesttir. `allowNegative={false}` eksi işaretini (negatif sıfır dahil) reddeder. `negativeDisplay="parentheses"` ile `(1.234,50)` ve `-1.234,50` aynı değeri verir. Yazarken veya odak çıkışında sayı taslağı değiştirilmez.
- Tek etiket ve hata için denetimin kendisini veya dış `Field` bileşenini kullanın. `ref`, `name`, `required`, `readOnly`, `disabled` ve `aria-describedby` gerçek `input` üzerindedir. Hatalı girişte **Tab** ile çıkıldığında açıklama görünür; düzeltirken odak ve seçim korunur.

## Gösterim ve tarih

`NumberText`, `AmountText` ve `formatDecimal(value, options)` **yerel taslak değil**, normalleştirilmiş metin veya sayı alır. `minimumFractionDigits` yalnızca eksik sıfırları ekler; fazla basamakları atmaz. Varsayılanı sayı için 0, tutar için yukarıdaki para hassasiyetidir. `useGrouping={false}` binlik gruplamayı kapatır. `currencyDisplay="code"` simge yerine kodu gösterir. Boş, geçersiz veya sonlu olmayan değer `—` ile gösterilir. Sayıya önceden dönüştürülmüş bir değerin kaybettiği basamaklar kurtarılamaz.

```ts
import { formatDecimal, parseDecimalDraft } from '@defter/ui/utils'

const result = parseDecimalDraft('9,007,199,254,740,993.0500', { locale: 'en-US', precision: 4 })
formatDecimal(result.normalized, { locale: 'en-US', currency: 'USD' }) // $9,007,199,254,740,993.0500
formatDecimal(result.normalized, { locale: 'tr-TR', currency: 'USD' }) // 9.007.199.254.740.993,0500 USD
```

`DateInput` için `value` yine taslaktır. `onChange(text, iso)` ikinci değerde geçerli gün için `YYYY-MM-DD`, aksi halde `null` iletir. `min` ve `max` ISO günleridir. `tr-TR` için `290224` → `29.02.2024`, `en-US` için `022924` → `02/29/2024`; her ikisi de `2024-02-29` verir. ISO girişi iki dilde de kabul edilir. Yalnız geçerli tarih odak çıkışında biçimlenir. İki haneli yıl 2000–2099 aralığındadır. **Bugün** cihazın yerel günüdür; işletmenin işlem günü değildir. Gerekirse `showToday={false}` kullanın. Yer tutucunun önceliği açık `placeholder`, `defaults.DateInput.placeholder`, ardından dilin tarih kalıbıdır.

`PeriodPicker` içinde seçili dönem listeden çıkar veya `disabled` olursa alan boş seçeneği ve kullanımda olmadığına dair hatayı gösterir. `required` ise form gönderilemez. Liste değişikliği `onChange` çağırmaz; uygulamanın tuttuğu kimlik yeniden kullanılabilir olduğunda alan onu tekrar gösterir.
