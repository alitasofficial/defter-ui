# Yerel tema, yoğunluk ve dil

`@defter/ui/styles.css` dosyasını uygulamanın CSS destekli girişine bir kez ekleyin. Hazır **Klasik** görünüm için bir kapsayıcıda `data-defter-ui=""`, **Ferah** için `data-defter-ui="wide"` yeterlidir. Bu durumda da bir React sağlayıcısı gerekmez. Kütüphane, başka uygulamaların form ve düğmelerini genel bir CSS sıfırlamasına tabi tutmaz.

Birden fazla yoğunluk, bir marka rengi, başka bir dil veya yerel varsayılanlar için aynı kapsama `DefterProvider` yerleştirin. Sağlayıcı kendi `div` öğesini oluşturur; ayrıca `data-defter-ui` eklemeyin.

```tsx
import { useState } from 'react'
import {
  Button, DefterProvider, Input, MoneyInput, Stack, useDefter, type DefterTheme,
} from '@defter/ui'
import '@defter/ui/styles.css'

const theme: DefterTheme = {
  colors: {
    primary: '#075944', primaryFill: '#10624b', onPrimary: '#fff',
    primarySoft: '#e6f5ef', focus: '#075944',
  },
  radii: { sm: '6px' },
}

function FormFields() {
  const { density, setDensity } = useDefter()
  const [text, setText] = useState('')
  return (
    <Stack>
      <Input label="Belge no" />
      <MoneyInput label="Bedel" value={text} onChange={setText} />
      <Button onClick={() => setDensity(density === 'classic' ? 'wide' : 'classic')}>
        {density === 'classic' ? 'Ferah görünüme geç' : 'Klasik görünüme geç'}
      </Button>
    </Stack>
  )
}

export function Example() {
  return (
    <DefterProvider
      defaultDensity="classic"
      locale="tr-TR"
      theme={theme}
      defaults={{
        Input: { size: 'large' },
        MoneyInput: { currency: 'TRY', currencyDecimals: { JPY: 0, KWD: 3 } },
      }}
    >
      <FormFields />
    </DefterProvider>
  )
}
```

## Dört ayrı karar

- **theme:** `colors`, `fontFamily`, `radii` ve `shadows` CSS değişkenlerine dönüşür. Örneğin `primaryFill` düğme zemini, `onPrimary` üzerindeki metin, `primary` ise yüzey üzerindeki vurgu rengidir. Koyu arayüz için yüzey, metin, soluk metin, durum renkleri, odak ve denetim kenarlıklarını birlikte seçin. `variables` gelişmiş, güvenilir CSS değerleri içindir; uzak kullanıcı verisini bu alana bağlamayın.
- **density:** menü ve satır aralıklarını belirler; yazı boyutunu değiştirmez. `density` ve `onDensityChange` dışarıdan yönetilen çifttir. Yalnızca başlangıç için `defaultDensity` verin. Sağlayıcı kendiliğinden kalıcı tercih yazmaz; kullanıcı tercihlerini saklamak tüketicinin sorumluluğundadır.
- **locale:** yerleşik sayı ve tarih biçimleri ile arayüz metinleri `tr-TR` ve `en-US` içindir. Diğer diller için tam yerelleştirme vaat edilmez. İleti başına değişiklik için örneğin `messages={{ 'common.close': 'Pencereyi kapat' }}` kullanın. Uygulamanın verdiği seçenek, sütun başlığı ve eylem metinleri çevrilmez. Yerel dil, para birimini veya mali dönemi seçmez. Düzenleme sırasında dili değiştiriyorsanız taslak metni eski kurallarla doğruladıktan sonra dönüştürün.
- **defaults:** aynı türdeki öğelerin ortak ayarlarıdır. Örneğin `defaults.Input.size` yalnız kendi boyutu belirtilmemiş girişlerde kullanılır. Dış sağlayıcı, iç sağlayıcı ve bileşenin açık özelliği sırasıyla öncelik kazanır. Türler için `DefterDefaults`, `DefterTheme`, `DefterContext` ve `DefterProviderProps` genel girişte yer alır.

## Sınırlı özelleştirme

`defaults={{ Field: { classNames: { label: 'belge-etiketi', error: 'belge-hatasi' } } }}` ile yalnız seçtiğiniz kapsamdaki alan parçalarını özelleştirin. Kararlı parça adları `root`, `label`, `hint` ve `error`; bu seçenek verildiğinde karşılıkları `data-defter-slot="field-root"` gibi işaretlenir. İç yerleşim sınıflarını hedeflemeyin. Tek bir giriş için `className` doğrudan doğal denetime verilir.

`Button` ve `LinkButton`, simge adı yanında dekoratif bir React öğesi de alır. Örneğin `<Button icon={<MyIcon />} aria-label="Raporu indir" />`. Yalnız bir simge görünüyorsa eylemin erişilebilir adını verin. Özel simge odaklanabilir bir kontrol içermemelidir.

## Kapsam ve odak

`useDefter()` en yakın kapsamdaki tercihleri, `t(key, fallback)` çevirisini ve `setDensity` işlemini sunar. İç kapsam belirtilmeyen ayarları üstten alır. `useDisplayMode` bir sağlayıcı içinde yalnız o kapsamı, sağlayıcı dışında ise önceki uygulamalarla uyumlu ortak sayfa tercihini yönetir.

Modal, çekmece, açılır yüzey ve bildirimler başka bir DOM düğümüne taşınsa da sağlayıcının yoğunluk, dil ve tema değişkenlerini kullanır. Uygulamaya özgü üst öğe seçicileri bu yüzeylere taşınmaz. Küçük bir kontrolü görmek için `Tooltip`, etkileşimli içerik için `Popover`, engelleyici bir karar için `Modal` veya `ConfirmDialog` kullanın. Açan düğme taşınacaksa `returnFocusRef` ile kalıcı bir dönüş hedefi seçin.

Tek ileti için `Toast`, art arda gelenler için `useToastQueue()` kullanın. `push(metin, { priority: 'critical' })` kullanıcı kapatana dek kalır. `duration: 0` süreyi kapatır. Kuyruk bir seferde yalnızca en eski iletiyi duyurur; `dismiss(id)` ve `clear()` öğeleri kaldırır. `toast` boş değilse `<Toast key={id} {...toast} />` ile gösterin. İşlemi engelleyen hatayı ayrıca ilgili alanda veya kalıcı bir `Alert` ile açıklayın.

Sunucuda ve ilk istemci oluşturmasında aynı dil, yoğunluk ve başlangıç verisini kullanın. Pencereler tarayıcı devraldıktan sonra açılır. Tarih ve saat gerektiren örneklerde sunucunun saati yerine uygulamanın iş gününü açıkça iletin.
