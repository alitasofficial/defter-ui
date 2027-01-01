# EditableRows · Seri giriş ve Excel'den yapıştırma

`EditableRows` kontrollüdür: geçerli taslağın sahibi `rows` değerini veren uygulamadır. Satırın **sıra numarasını değil**, sıralamada ve düzenlemede değişmeyen benzersiz bir `rowKey` kullanın. Yeni satırlarda da aynı kural geçerlidir. Örneğin aşağıdaki formda tutar metin olarak saklanır; `12,` sıfıra çevrilmez.

```tsx
import { useRef, useState } from 'react'
import { EditableRows, Input, MoneyInput, type EditableRowColumn } from '@defter/ui'
import '@defter/ui/styles.css'

type Line = { id: number; code: string; amount: string }

const columns: EditableRowColumn<Line>[] = [
  {
    key: 'code',
    paste: (row, code) => (/[\r\n]/.test(code) ? null : { ...row, code }),
    error: (row) => (row.code === '' ? 'Kod girin.' : undefined),
  },
  {
    key: 'amount',
    paste: (row, amount) => (/[\r\n]/.test(amount) ? null : { ...row, amount }),
    error: (row) => (row.amount.endsWith(',') ? 'Tutarı tamamlayın.' : undefined),
  },
]

export function Lines() {
  const nextId = useRef(2)
  const [rows, setRows] = useState<Line[]>([{ id: 1, code: 'A', amount: '12,' }])
  return (
    <EditableRows
      label="Kalemler"
      rows={rows}
      rowKey={(row) => row.id}
      createRow={() => ({ id: nextId.current++, code: '', amount: '' })}
      onChange={setRows}
      minRows={1}
      maxRows={200}
      enterNavigation
      columns={columns}
      renderRow={(row, { index, cell, update }) => (
        <>
          <Input
            {...cell('code')}
            label={`Kod ${index + 1}`}
            value={row.code}
            onChange={(event) => update({ ...row, code: event.target.value })}
          />
          <MoneyInput
            {...cell('amount')}
            label={`Tutar ${index + 1}`}
            value={row.amount}
            onChange={(amount) => update({ ...row, amount })}
          />
        </>
      )}
    />
  )
}
```

## Klavye ve satır işlemleri

- **Tab / Shift + Tab** doğal odak sırasını izler. **Alt + ↑ / ↓** aynı sütuna geçer. Sütunlar satıra göre değişebiliyorsa alanları `cell(key)` ile işaretleyin; aksi halde düzenlenebilir alan sırası kullanılır. Seçim kutularının kendi ok kısayolları korunur.
- **Enter** varsayılan olarak formun doğal davranışını korur. `enterNavigation` açılırsa tek satırlı metin ve sayı alanlarında **Enter / Shift + Enter** ileri / geri ilerler. Gizli, devre dışı ve salt okunur alanları, yardımcı düğmeleri ve silme eylemini atlar. İlk ve son sınırda odak yerinde kalır; otomatik ekleme veya gönderim yapılmaz. Çok satırlı metinde Enter satır sonudur.
- **Ctrl / ⌘ + Enter** veya **Satır ekle** yeni satırı oluşturur. Odak, tüketici değişikliği yansıttığında yeni satıra geçer. `maxRows` yeni satır sayısını sınırlar; mevcut satırları kesmez.
- Satırın **Sil** düğmesi `minRows` (varsayılan 0) veya `canRemoveRow(row, index)` engelliyorsa kapalıdır. Silme sonrasında odak sonraki satıra, o yoksa öncekine, liste boşsa ekleme düğmesine geçer. Delete tuşu satır silmez. Silme onayı ve kaydı uygulamanın kararıdır.

## Yapıştırma ve hata sözleşmesi

1. `columns` sırası ekrandaki işaretli hücre sırasıdır. Anahtarları benzersiz tutun; `{...cell(key)}` özelliklerini doğrudan ilgili Defter alanına verin. `error(row, index)` mesajı alanın mevcut `error` sözleşmesiyle gerçek girişe bağlanır. Birim ve dış açıklamalar korunur. Hata taslağı reddetmez; kaydetme kurallarını uygulama belirler.
2. En az bir sütunda `paste` varsa, işaretli tek satırlı girişte sekme veya satır sonu içeren düz metin bir aralık olarak ele alınır. **Odaktaki hücreden itibaren** aralığın tamamı yazılır; yalnızca eksik satırlar `createRow()` ile oluşturulur. Tek değerler ve çok satırlı metin kontrolü doğal yapıştırmayı kullanır.
3. Excel/TSV sekmesi sütun, CRLF/LF/CR satır ayırır. Son satır sonu fazladan satır eklemez. Boş hücre ilgili değeri `''` ile değiştirir; baştaki ve sondaki boşluklar korunur. Tırnaklı hücrelerde sekme ve satır sonu metindir, çift tırnak iki kez yazılır. Virgül ayraç değildir: `1.234,50`, `0`, `12,` olduğu gibi gelir. Sayı dönüştürme, formül çalıştırma veya CSV tahmini yapılmaz.
4. `paste(row, text, index)` **saf** ve eşzamanlı olmalıdır. Soldan sağa işlenmiş taslaktan aynı kimlikle yeni bir satır döndürün. Gelen nesneyi veya iç alanlarını değiştirmeyin; bu işlevde kayıt, istek ya da durum güncellemesi yapmayın. Yeni satır henüz ekranda değildir; kilitleri ve hedef denetimin gösteremeyeceği değerleri (örneğin tek satırlı kodda satır sonunu) dönüştürücüde `null` döndürerek reddedin. `createRow` sadece taslak üretmelidir; reddedilen aralık bir geçici kimliği tüketebilir.
5. **Başarıda `onChange(nextRows)` bir kez, hatada hiç çağrılmaz.** Düzensiz aralık, bozuk tırnak, pano okuma hatası, sütun/satır taşması, kilitli ya da eşleşmeyen hedef, eksik dönüştürücü, değişen/yinelenen satır anahtarı, `null` veya dönüştürme hatası tüm aralığı reddeder. Kullanıcı uyarıyı görür, taslak ve odak korunur; başarılı düzeltmede uyarı kalkar. Örneğin iki sütuna `A\t1,25\nB` yapıştırmak ilk satırı bile değiştirmez.
6. Tek yapıştırmada en fazla **1.000 satır, 10.000 hücre ve 1.000.000 UTF-16 kod birimi** kabul edilir. Bu sınırlar bir uygulamanın yetki ve iş kuralı kontrollerinin yerine geçmez.
