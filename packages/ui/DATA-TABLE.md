# DataTable · görünüm, seçim ve çıktı

`Table` sabit rapor, `DataTable` aranabilen ve seçilebilen kayıt listesi, `EditableRows` düzenlenen satırlar içindir. `@defter/ui/styles.css` dosyasını uygulama girişinde bir kez yükleyin; tabloyu `DefterProvider` veya `data-defter-ui` kapsamına yerleştirin. Kayıt ve sütun anahtarlarını etiketlerden, dil seçiminden ve sıralamadan bağımsız tutun.

## Yerel liste ve saklanabilir görünüm

```tsx
import { useState } from 'react'
import { DataTable, type Column, type TableColumnState } from '@defter/ui'

type Item = { id: string; name: string; count: number }
const columns: Column<Item>[] = [
  { id: 'code', label: 'Kod', get: (row) => row.id, link: true, width: 112 },
  { id: 'name', label: 'Ürün', get: (row) => row.name, minWidth: 128, maxWidth: 480 },
  {
    id: 'count',
    label: 'Adet',
    get: (row) => row.count,
    numeric: true,
    summary: (rows) => rows.reduce((sum, row) => sum + row.count, 0),
  },
]

function Inventory({
  rows,
  saved,
  save,
}: {
  rows: Item[]
  saved: Partial<TableColumnState>
  save: (value: TableColumnState) => void
}) {
  const [layout, setLayout] = useState(saved)
  const [keys, setKeys] = useState<string[]>([])
  return (
    <DataTable
      label="Envanter"
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      selectable
      selectedKeys={keys}
      onSelectionChange={setKeys}
      columnState={layout}
      onColumnStateChange={(next) => {
        setLayout(next)
        save(next)
      }}
      resizable
      pinnable
    />
  )
}
```

- Varsayılan görünüm: arama ve filtre yok, sıralama yok, ilk sayfa, 25 kayıt. `pageSize` özel bir sayı veya yerel listede `'all'` olabilir. Bir defalık başlangıç için `initialView`; dışarıdan yönetmek için `view` ve `onViewChange` kullanın. Arama metni olduğu gibi iletilir; Türkçe arama normalleştirmesi yalnız yerel karşılaştırmada kullanılır. Metin sıralamasında sağlayıcının dili geçerlidir.
- `TableColumnState` JSON ile saklanabilir: `{ order: ['name','code','count'], hidden: ['count'], pinned: ['code'], widths: { name: 240 } }`. Kısmi başlangıç için `initialColumnState`, kontrollü kullanım için `columnState` verin. Düzen değiştiğinde `onColumnStateChange` tam, güncel anlık görüntüyü verir. Kontrollü değer geri beslenmeden ekranda değişmez; geri çağrı yoksa salt okunurdur. Saklama yeri, kullanıcı ve liste ayrımı, sürüm geçişi ve kaydetme hatasının yönetimi tüketiciye aittir. Bileşen kendiliğinden tarayıcı deposuna yazmaz.
- Eski veya yinelenen tercihler elenir. Yeni sütunlar tanım sırasıyla sona eklenir; açıkça gizlenmedikçe görünür. Tanımlanan `Column.id` benzersiz ve boş olmayan bir metin olmalıdır. Belirsiz kimlik hata verir. Kimliksiz sütunlar eski konuma bağlı davranışı sürdürür; otomatik kimlikleri kalıcı anahtar olarak kullanmayın.
- Eski `initialHiddenColumns`, `hiddenColumns`, `onHiddenChange`, `initialColumnOrder`, `columnOrder` ve `onColumnLayoutChange` özgün `columns` indisleriyle çalışır. Geçişte kayıtlı indisleri **kaydedildikleri sürümün** sütun kimliklerine çevirin. Aynı alanı iki API'den yönetmeyin; kontrollü kimlik düzeninde belirtilmiş `hidden` ve `order` önceliklidir. Eski `TableView.sort` indisi geçerlidir; mevcutsa `sortId` önceliklidir. Kaybolan veya gizlenen bir sıralama anahtarı başka bir sütuna uygulanmaz.
- **Sütunlar** penceresinde oklar veya sürüklemeyle sırayı değiştirin. **Uygula** kaydeder; Escape ve **Vazgeç** taslağı atar. **Sırayı sıfırla** görünürlüğü değiştirmez. Pencere açıkken şema yenilenirse yalnızca değiştirdiğiniz görünürlükler kimlikle korunur. Diğer sütunlar, geçici olarak kaldırılıp geri gelseler bile güncel görünürlük ayarını izler.
- `resizable` başlık kenarına odaklanabilir bir ayırıcı ekler. Sol/Sağ ok 8 px, Shift ile 32 px değiştirir. Home/End alt/üst sınırı seçer. İşaretçiyi bıraktığınızda genişlik uygulanır; Escape iptal eder. Varsayılan genişlik 160, alt sınır 80, üst sınır 1000 CSS pikselidir. `width`, `minWidth`, `maxWidth` ile değiştirin; alt sınır en az 48'dir.
- `pinnable` ile başlıktaki kilit düğmesine tıklayın veya Space/Enter kullanın. Sabit sütunlar solda, kendi aralarındaki kayıtlı sırayla görünür. Çıktı sırası da aynıdır. Dar kapsayıcıda diğer sütunlara erişim için en az 80 px bırakmayan sütunun yapışması durur; tercih kaybolmaz. Normal tabloda doğal hücre ölçüleri korunur. Sabitleme veya genişlik tayiniyle sabit ölçüler ve tablo içinde yatay kaydırma kullanılır.

## Sunucunun yönettiği sorgu

`rows` yalnızca **mevcut sayfanın** kayıtları, `server.total` ise arama ve filtreler uygulanmış **tüm** sonucun sayısıdır. Sunucu kipinde bileşen gelen satırları tekrar kesmez, aramaz, süzmez veya sıralamaz. Her yanıtta en fazla istenen kadar kayıt göndermek sunucunun sorumluluğudur. `'all'` seçeneği sunulmaz; eski bir `'all'` görünümü 25'e döner.

```tsx
import { useState } from 'react'
import { DataTable, type TableView } from '@defter/ui'

// Item ve columns önceki örnekteki tanımlardır.
function SearchResults({
  rows,
  total,
  loading,
  error,
  request,
}: {
  rows: Item[]
  total: number
  loading: boolean
  error?: string
  request: (query: TableView) => void
}) {
  const [view, setView] = useState<TableView>({
    q: '',
    page: 1,
    size: 25,
    sort: -1,
    dir: 1,
    from: '',
    to: '',
    filters: {},
    expanded: false,
  })
  return (
    <DataTable
      label="Ürünler"
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      view={view}
      onViewChange={setView}
      server={{
        total,
        loading,
        error,
        onRequest: request,
        dateFilter: true,
        filters: [{ key: 'status', label: 'Durum', options: [['', 'Tümü'], 'Etkin'] }],
      }}
    />
  )
}
```

`onViewChange` ile görünümü hemen güncelleyin; geciktirmek istiyorsanız yalnızca ağ isteğini geciktirin. `server.onRequest` arama, tarih, filtre, sıralama, sayfa ve boyut değişikliğinde yeni `TableView` değerini, **Yeniden dene** ile de geçerli sorguyu verir. İlk yüklemeyi tüketici başlatır. Başarılı yanıtta geçerli sayfa son sayfayı aşıyorsa tablo son geçerli sayfayı bir kez ister ve `onViewChange` ile bildirir. Filtre panelini açmak istek değildir. Aynı isteği hem görünüm değişiminden hem `onRequest` üzerinden başlatmayın. Eski yanıtları iptal etmek veya istek kimliğiyle ayıklamak, URL ve önbellek yönetimi, sunucuda sütun kimliklerini izinli alanlara çevirmek tüketiciye aittir.

Sayfa 1'den başlar. Sıralama yönü `1` artan, `-1` azalan; `sort: -1` sıralama yok demektir. Arama, tarih ve filtre değişikliği ilk sayfaya döner ve seçim sıfırlama isteği üretir. Tarihler dahilî `YYYY-MM-DD` sınırlarıdır. Yerel `date` ve `filters[].match` işlevlerini vermeden filtre göstermek için `server.dateFilter` ve `server.filters` kullanın. `loading` ve `error` sırasında eski satırlar ve çıktı kullanılamaz; arama taslağı korunur. Varsayılan toplam yüklü sayfaya aittir; sunucu genel toplamı için `renderSummary` ile sunucudan gelen değeri açıkça etiketleyin.

## Seçim ve özet

`selectable` sürekli, `selectable="toggle"` açılıp kapatılabilen seçim sunar. Başlangıç: `initialSelectedKeys`. Kontrollü seçim: `selectedKeys` ve `onSelectionChange(keys, loadedRows)`. `selectable="toggle"` ile sonradan gelen dolu `selectedKeys` de seçimi etkinleştirir. Kipi kapatmak temizleme isteği gönderir; sahibi anahtarları temizleyene kadar seçim geçerlidir. `rowKey` benzersiz ve değişmeyen bir metin döndürmelidir. Sayfa seçimi sanal pencereyi değil **geçerli sayfanın tamamını** kapsar.

```tsx
<DataTable
  label="Envanter"
  rows={rows}
  columns={columns}
  rowKey={(row) => row.id}
  selectable
  renderSummary={({ rows, selected, selectedKeys, total }) =>
    selectedKeys.length
      ? `Seçilen: ${selectedKeys.length} · Yüklü: ${selected.length}`
      : `Kayıt: ${total} · Özetlenen: ${rows.length}`
  }
/>
```

- `renderSummary` yerleşik alt toplam satırının yerine geçer. `TableSummary` içindeki `rows` seçilmiş yüklü kayıtları, seçim yoksa filtreli kayıtları (sunucuda sayfayı) verir. `pageRows`, `columnIds`, `view`, `server` de mevcuttur. CSV ve kopya için React içeriği yerine `Column.summary` ve `exportValue` kullanılır.
- `header` içinde eski `selected` ve `exportCsv()` yanında `selectedKeys`, `clearSelection()`, `canExportCsv` vardır. Özel başlık verilince varsayılan CSV düğmesinin yerini tüketici alır.
- Yerel seçim sayfalar arasında korunur, kaldırılan satır listeden gerçekten çıkınca düşer. Sunucu kipinde yüklenmemiş anahtar başka sayfada olabilir; korunur. Eksik seçimde varsayılan seçim çıktısı, toplu silme ve yerleşik toplam kapatılır. Tüm seçimi dışarı aktarmak için tüketici anahtarları sunucuya göndermeli veya bütün seçili kayıtları yüklemelidir. Liste kapsamı yeniden kullanıldığında kontrollü seçimi de yenileyin.

## Çıktı ve güven sınırı

```tsx
<DataTable
  label="Envanter"
  rows={rows}
  columns={columns}
  rowKey={(row) => row.id}
  selectable
  output={{
    csv: { rows: 'filtered', columns: ['code', 'count'], totals: true },
    copy: { rows: 'selected', columns: ['code'] },
    print: { rows: 'page', totals: false },
  }}
  onOutput={({ kind, scope, columnIds, rowKeys }) => showScope(kind, scope, columnIds, rowKeys)}
/>
```

- Her kanal için `false` kapatır. `rows: 'auto'` varsayılandır: varsa seçim, yoksa yerelde tüm sonuç, sunucuda geçerli sayfa. `'page'` yalnız geçerli sayfa, `'selected'` yalnız seçim, `'filtered'` tüm yerel sonuçtur. Boş seçim, eksik sunucu seçimi veya sunucuda `'filtered'` başka satırlarla doldurulmaz.
- `columns` izin listesidir; yalnız görünür sütunlarla kesişimi **tablodaki sırada** alınır. Boş listede çıktı yoktur. Devir seçime eklenmez; sayfalı çıktıda sadece ilk sayfaya eklenir. Toplam varsayılanı CSV'de `exportTotals`, kopyada kapalı, baskıda açıktır.
- `onOutput` bir **çıktı girişimini** bildirir; dosyanın kaydedildiğini, panoya yazıldığını veya baskının tamamlandığını doğrulamaz. `TableOutput` kanal, gerçek kapsam, sıralı satır anahtarları ve sütun kimlikleri yanında `view`, `total`, `server`, `includesOpening`, `includesTotals` içerir. Anahtarları ve aramayı hassas bilgi gibi işleyin.
- CSV ve panoda formül gibi başlayabilecek metinler tek tırnakla korunur; sayısal negatifler sayı kalır. Pano hücrelerindeki sekme ve satır ayırıcıları boşluğa dönüşür. Pano yazımı reddedilirse yalnızca girişim anındaki metin elle kopyalanabilir. Kapsam veya metin değişirse pencere açılmaz; açıksa kapanır. Baskı, tarayıcının `beforeprint` / `afterprint` olaylarını kullanır. Açık bir baskı politikası varsa özel başlık, üst içerik, alt eylemler ve React özeti basılmaz; yalnız izinli sütunların yerleşik toplamı kullanılabilir.
- Görünür sütun kalmazsa kayıtlar, özel alanlar ve çıktılar hazırlanmaz; seçim temizlenir veya kontrollü sahibine temizleme isteği iletilir. Düzenleme açıksa **Sütunlar** ile geri dönün. Gizleme yetkilendirme değildir: yerel arama gizli alanları inceleyebilir. İstemcinin görmemesi gereken veriyi hiç göndermeyin. Özel hücre ve özet işlevlerinde başka alanları ortaya çıkarmamak tüketicinin sorumluluğudur.

## Büyük listeler

Önce sayfalama kullanın. Çok büyük veri için sunucuda filtreleme ve sayfalama tercih edin. **Eş yükseklikte, salt okunur** satırlar için ayrıca `pageSize="all"` ve `virtualize={{ height: 320, rowHeight: 44, overscan: 4 }}` verebilirsiniz. Ölçüler CSS pikselidir. Pencerede görünenler, iki yandaki tampon satırlar ve gerekirse odağı taşıyan tek ek satır DOM'da tutulur. Tablo gerçek satır sayısını ve konumlarını erişilebilirlik ağacına bildirir.

Sanallaştırma veri indirme, yerel arama, özetleme veya tüm kayıtları dışarı aktarma maliyetini kaldırmaz. Baskıda istenen satırlar tam olarak oluşturulur; büyük çıktılar için `print: { rows: 'page' }` veya `print: false` seçin. Değişken yükseklik, çok satırlı açıklama, hücre içinde saklanan düzenleme taslağı, tarayıcının sayfada bul özelliği veya bütün kayıtların aynı anda erişilebilir olması gerekiyorsa sayfalamada kalın.
