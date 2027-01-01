# Seçim, ek alanlar ve ilerleme

Genel girişten alın, uygulamada `@defter/ui/styles.css` dosyasını bir kez yükleyin. Bileşenleri `DefterProvider` içinde veya `data-defter-ui=""` (Klasik) / `data-defter-ui="wide"` (Ferah) kapsamına yerleştirin. Ferah görünüm liste satırlarını genişletir; alan boyutunu `size`, genişliğini `fieldWidth` belirler.

## Tek seçim, anahtar ve çoklu seçim

```tsx
import { useState } from 'react'
import { Field, Form, MultiSelect, RadioGroup, Switch, type ChoiceOption } from '@defter/ui'

const regions: readonly ChoiceOption[] = [
  [0, 'Merkez'],
  ['west', 'Batı'],
  { value: 'old', label: 'Arşiv', disabled: true },
]

export function Preferences() {
  const [selected, setSelected] = useState<string[]>([])
  const [notify, setNotify] = useState(false)

  return (
    <Form layout="vertical">
      <RadioGroup
        name="frequency"
        label="Sıklık"
        options={['Günlük', 'Haftalık']}
        orientation="horizontal"
        required
      />
      <Switch
        name="notify"
        label="Bildirimleri aç"
        checked={notify}
        onChange={(event) => setNotify(event.currentTarget.checked)}
      />
      <Field label="Bölgeler" hint="En az bir bölge seçin" required>
        <MultiSelect
          name="region"
          options={regions}
          value={selected}
          onChange={setSelected}
          fieldWidth="medium"
        />
      </Field>
    </Form>
  )
}
```

- **RadioGroup:** Az sayıda, aynı anda görülmesi gereken alternatifler için; çok sayıda seçenek için `Select` veya `Combobox` kullanın. Grup etiketini doğrudan `label` ile verin; doğal `legend` grubun adıdır. Etiketi dışarıdan veriyorsanız grup adını ayrıca `aria-label` veya `aria-labelledby` ile bağlayın. Her grubun aynı form içinde kendine ait bir `name` değeri olmalı. Ok tuşları seçenekler arasında gezinir, Boşluk seçer. `id` ve `ref` ilk etkin radyoya gider. `value={null}` seçim yok demektir. `onChange` seçilen anahtarı **metin** olarak verir.
- **Switch:** Açık / kapalı bir ayar içindir. Bir beyanın kabulü için `Checkbox` daha uygundur. `checked` / `defaultChecked` ile çalışır, `onChange` doğal giriş olayıdır. Boşluk veya etiket tıklaması durumu değiştirir. İşaretlenmeyen anahtar form verisine katılmaz; işaretliyse doğal `value` (varsayılan `"on"`) gönderilir.
- **MultiSelect:** Aynı alandan birden fazla anahtar seçmek ve kaldırmak içindir. `value` ve `defaultValue` metin dizisi, `onChange` yeni metin dizisidir. Her seçim aynı adla ayrı bir değer olarak gönderilir: `new FormData(form).getAll('region')`. Arama metni gönderilmez ve tek başına `required` koşulunu sağlamaz. `id` ve `ref` görünür arama girişine gider.

`ChoiceOption`, `Select` seçeneklerini (metin, sayı veya `[anahtar, etiket]`) ve `{ value, label, disabled? }` nesnelerini kabul eder. Anahtarlar boş olmayan, metne dönüştüğünde de benzersiz değerler olmalı. `0` geçerlidir; `0` ve `"0"` aynı anahtardır. Çoklu seçimde seçenek listesi yenilenirken kaybolan değer **silinmez**; etiketi gelene kadar anahtarıyla gösterilir. Liste geçici olarak boşalsa bile seçili anahtarın son bilinen kilidi korunur: etiket düğmesi, Backspace ve toplu temizleme kilitli seçimi silemez. Seçenek döndüğünde güncel `disabled` değeri geçerlidir. Listedeki durumu hiç bilinmeyen anahtar kaldırılabilir. Tüketici kabul edilen değerleri sunucuda da doğrulamalıdır.

### Çoklu seçimde klavye ve büyük liste

- Yazmak, Türkçe harfleri de dikkate alarak seçenek **etiketlerinde** arar. Yukarı / Aşağı etkin seçenekler arasında dolaşır. Enter vurgulu seçeneği ekler veya çıkarır. Aynı aramayla başka bir seçim daha yapılabilir.
- Arama boşken Home / End ilk / son etkin seçeneğe gider. Page Up / Page Down veya sayfa düğmeleri bir önceki / sonraki 40 sonuçluk bölümü açar. Bir seferde en fazla 40 seçenek DOM'a eklenir. Arama bütün yerel listede yapılır; seçili etiket ve gizli form girdisi sayısı seçim sayısıyla artar.
- Escape arama metnini temizler ve listeyi kapatır; seçimleri değiştirmez. Tab veya dışarı tıklama seçimi onaylamadan kapatır, arama taslağını korur. Boş aramada Backspace son kaldırılabilir seçimi siler. Her kaldırılabilir etiketin ayrı bir silme düğmesi vardır.
- Kontrollü alanlarda değişikliği tüketici kabul edip yeni değeri iletmelidir. Kontrolsüz kullanımda `defaultValue` veya `defaultChecked` verin. `disabled` alanı form verisinden çıkarır; `readOnly` değişikliği önler ama mevcut değeri gönderir. Aynı alanın yaşamı boyunca kontrollü / kontrolsüz kip değiştirmeyin.

## Dosya ve parola

```tsx
import { FileInput, PasswordInput, Stack } from '@defter/ui'

export function Credentials({ error }: { error?: string }) {
  return (
    <Stack>
      <FileInput label="Belgeler" name="documents" multiple accept=".pdf" required />
      <PasswordInput
        label="Yeni parola"
        name="password"
        autoComplete="new-password"
        minLength={12}
        hint="En az 12 karakter"
        error={error}
        required
      />
    </Stack>
  )
}
```

`FileInput` gerçek bir dosya girişidir. Tarayıcı güvenliği nedeniyle kontrolsüzdür; `value`, `defaultValue` veya `readOnly` almaz. Dosyaları `onChange` içindeki `event.currentTarget.files` veya `ref.current?.files` ile okuyun. Temizleme tüm seçimi kaldırır ve değişikliği bildirir. `accept` dosya seçiciye ipucudur; içerik, boyut, izin ve yükleme denetimleri tüketiciye aittir. Doğal form gönderiminde `encType="multipart/form-data"` kullanın.

`PasswordInput` başlangıçta maskelidir. Göster / gizle düğmesi değeri değiştirmez. `autoComplete` varsayılanı `current-password` değeridir. Kontrollü kullanımda `value` ve doğal `onChange`, kontrolsüz kullanımda `defaultValue` kullanılır. Sunucu çıktısına gerçek parola koymayın. İki kontrolde de `ref` doğal girişe gider. İptal edilmeyen form sıfırlaması dosya seçimini kaldırır ve parolayı maskeler.

Alanlarda etiketi, yardım ve hata metinlerini bir kez tanımlayın. Örneğin başarısız kayıt sonrası yalnız `error` değerini değiştirin; kontrolün `key` değerini hatayla değiştirmek taslağı siler. Dış `Field` ile ortak kimliği `Field` üzerine verin. Yalnızca hata metni göstermek gönderimi engellemez; doğrulamayı tüketici yönetir.

## Akordeon, ilerleme ve erişilebilir metin

```tsx
import { Accordion, Button, Input, Progress, VisuallyHidden } from '@defter/ui'

export function Details({ completed }: { completed?: number }) {
  return (
    <>
      <Accordion
        label="Ek bilgiler"
        items={[
          { value: 'note', label: 'Notlar', content: <Input label="Not" name="note" /> },
          { value: 'help', label: 'Yardım', content: 'İsteğe bağlı bir not girin.' },
        ]}
      />
      <Progress label="İşlenen kayıtlar" value={completed} max={200} />
      <Button icon="download">
        İndir<VisuallyHidden> — kayıt listesi</VisuallyHidden>
      </Button>
    </>
  )
}
```

- `AccordionItem` için benzersiz ve kararlı bir `value`, etkileşimsiz bir başlık (`label`) ve `content` verin. Varsayılan tek açık bölüm kipinde `value` / `defaultValue` metin veya `null`; `multiple` ile metin dizisidir. Kontrollü kullanımda `onChange` aynı biçimde yeni değeri bildirir. `headingLevel` varsayılanı 3'tür. Başlıklarda Enter / Boşluk açıp kapatır, Yukarı / Aşağı ve Home / End etkin başlıklar arasında gezinir.
- Kapanan panel kaldırılmaz; girdiler korunur ve forma katılır. Doğal form doğrulamasında ilk hatalı kontrolü içeren kapalı bölüm açılır. Kontrollü kullanımda açma isteğini işleyin. Sunucu hatalarını gösterirken ilgili bölümü tüketici açmalıdır. `disabled` başlığın açılıp kapanmasını engeller, içeriğin form kontrollerini devre dışı bırakmaz. Kilitli bir bölümde zorunlu alan gizlemeyin.
- `Progress` doğal bir ilerleme göstergesidir. Varsayılan `max={100}`, sıfır geçerli değerdir. Eksik, sonlu olmayan veya sınır dışı değer ile geçersiz üst sınır, yanlış bir tamamlanma yüzdesi yerine belirsiz durum gösterir. `showValue={false}` görünür yüzdeyi gizler. Yüzde, sağlayıcının yerel biçimini kullanır.
- `VisuallyHidden` metni görsel olarak gizler ama erişilebilirlik ağacında tutar. İçindeki bağlantı odaklanınca görünür. Parola veya gizli veriyi saklama yöntemi değildir.
