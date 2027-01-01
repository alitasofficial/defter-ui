import type { ComponentType } from 'react'
import type { IconName } from '@defter/ui'
import { financial } from './financial'
import { additions } from './additions'
import { workflows } from './workflows'

type Prop = [name: string, type: string, usage: string]
type PublicName = Extract<keyof typeof import('@defter/ui'), Capitalize<string>>
export type Definition = [
  name: PublicName,
  group: string,
  icon: IconName,
  summary: string,
  props: Prop[],
]
const fieldWidth: Prop = [
  'fieldWidth',
  'FieldWidth',
  'small: 200 px, medium: 416 px. Dar alanda küçülür. Belirtilmezse yerleşime uyar.',
]
const field: Prop[] = [
  ['label', 'ReactNode', 'Alan etiketi'],
  fieldWidth,
  ['required', 'boolean', 'Zorunluluk işareti ve tarayıcı doğrulaması'],
  ['hint', 'ReactNode', 'Yardımcı metin'],
  ['error', 'string', 'Hata mesajı, ipucunun yerini alır'],
  ['full', 'boolean', 'Izgarada satırın tamamını kaplar'],
]
const sizeHelp = 'small: 24 px, default: 27 px (varsayılan), large: 36 px.'
const controlSize: Prop = ['size', 'ControlSize', sizeHelp]
const getToday: Prop = [
  'getToday',
  '() => string',
  'Hazır dönemler için güncel iş gününü YYYY-AA-GG biçiminde döndürür. Varsayılan tarayıcının yerel günüdür.',
]
const nativeSize: Prop = [
  'size',
  'ControlSize | number',
  sizeHelp + ' Sayısal değer, HTML size niteliğine aktarılır.',
]
const buttonDetails: Prop[] = [controlSize, ['icon', 'IconName', 'Metnin solundaki Lucide simgesi']]
const basic = 'Temel',
  data = 'Veri gösterimi',
  forms = 'Formlar',
  nav = 'Gezinme',
  layout = 'Yerleşim',
  feedback = 'Geri bildirim'
export const groups = [basic, data, forms, 'Finans', 'Operasyon', nav, layout, feedback]
const definitions: Definition[] = [
  [
    'Button',
    basic,
    'square-mouse-pointer',
    'Bir işlemi başlatır veya formu gönderir.',
    [
      ['variant', 'default | primary | danger | ghost | link | plain', 'Renk ve vurgu'],
      ...buttonDetails,
      ['loading', 'boolean', 'Yüklenirken düğmeyi devre dışı bırakır'],
      ['type', 'button | submit | reset', 'Varsayılan değer button'],
      ['onClick', 'MouseEventHandler', 'Tıklama olayı'],
    ],
  ],
  [
    'Card',
    data,
    'panel-top',
    'Başlık, içerik ve alt eylemleri aynı kartta toplar.',
    [
      ['title', 'ReactNode', 'Kart başlığı'],
      ['extra', 'ReactNode', 'Başlığın yanındaki eylem veya durum'],
      ['footer', 'ReactNode', 'Alt satır'],
      ['padded', 'boolean', 'İç boşluk ekler. Tabloda false kullanın.'],
      ['children', 'ReactNode', 'Kart içeriği'],
    ],
  ],
  [
    'DataTable',
    data,
    'table-2',
    'Arama, filtreleme, sıralama, seçim, sütun düzeni, sayfalama ve CSV aktarımı sunar.',
    [
      ['label', 'string', 'Erişilebilir başlık ve CSV dosya adı'],
      ['rows', 'T[]', 'Görüntülenecek kayıtlar'],
      [
        'columns',
        'Column<T>[]',
        'Her sütunda label ve get gereklidir. render hücreyi, summary toplamı belirler.',
      ],
      ['rowKey', '(row: T) => string', 'Tekil ve değişmeyen satır kimliği'],
      ['rowHref', '(row: T) => string', 'Detay bağlantısı. Ana sütunu link ile belirtin.'],
      ['filters', 'DataFilter<T>[]', 'key, label, options ve match ile tanımlanan seçimler'],
      [
        'date',
        '(row: T) => string',
        'Tarih menüsünü gösterir. YYYY-AA-GG biçiminde tarih döndürür. Tarihsiz satırlar yalnızca Tüm zamanlar seçiliyken görünür.',
      ],
      ['dateLabel', 'string', 'Tarih menüsünün adı. Varsayılan: Tarih.'],
      getToday,
      ['dateLabels', '[string, string]', 'Özel aralık için başlangıç ve bitiş alanlarının adları'],
      ['search', '(row: T) => string', 'Aramaya eklenen metin'],
      ['pageSize', 'PageSize', 'Varsayılan 25. Sayfalamanın yanında 25, 50, 100 veya Tümü seçilebilir.'],
      [
        'selectable',
        "boolean | 'toggle'",
        'Varsayılan kapalıdır. true kutuları, toggle ise Satır seç düğmesini gösterir.',
      ],
      ['onRemove', '(rows: T[]) => void', 'Seçilen kayıtları silme isteği'],
      ['header', '(actions) => ReactNode', 'selected ve exportCsv ile özel başlık üretir'],
      ['above', '(rows: T[]) => ReactNode', 'Filtrelenmiş kayıtlar için özet alanı'],
      ['footer', 'ReactNode', 'Alt eylemlere eklenen içerik'],
      [
        'initialView / onViewChange',
        'TableView / callback',
        'Arama, sıralama ve sayfa durumunu geri yükler veya bildirir',
      ],
      ['initialHiddenColumns', 'number[]', 'Sadece ilk açılışta gizlenecek sütun indisleri.'],
      [
        'hiddenColumns / onHiddenChange',
        'number[] / callback',
        'Gizli sütunları columns dizisindeki indisleriyle yönetir. Görüntüleme sırası bu indisleri değiştirmez.',
      ],
      [
        'initialColumnOrder',
        'number[]',
        'İlk açılıştaki sütun sırası. Belirtilmeyen sütunlar sona eklenir.',
      ],
      [
        'columnOrder / onColumnLayoutChange',
        'number[] / (layout: ColumnLayout) => void',
        'Sütun sırasını dışarıdan yönetir. Uygula, sırayı (order) ve gizli sütunları (hidden) birlikte bildirir.',
      ],
      ['openingLabel', '(from: string) => string', 'Devir satırı etiketi'],
      ['summaryLabel', 'string', 'Toplam satırı etiketi'],
      ['exportTotals', 'boolean', 'Toplam satırını CSV dosyasına ekler'],
      ['emptyAction', 'ReactNode', 'Boş liste eylemi'],
    ],
  ],
  [
    'Badge',
    data,
    'tag',
    'Durumu metin ve renkle gösterir.',
    [
      ['tone', 'info | success | warning | danger | neutral | purple', 'Durum rengi'],
      ['children', 'ReactNode', 'Kısa durum metni'],
    ],
  ],
  [
    'StatCard',
    data,
    'panels-top-left',
    'Bir tutarı veya göstergeyi öne çıkarır.',
    [
      ['label', 'ReactNode', 'Gösterge adı'],
      ['value', 'ReactNode', 'Biçimlendirilmiş değer'],
      ['href', 'string', 'İlgili detaya isteğe bağlı bağlantı'],
    ],
  ],
  [
    'LinkButton',
    basic,
    'link',
    'Düğme görünümünde bir bağlantı oluşturur.',
    [
      ['variant', 'default | primary | danger | ghost', 'Renk ve vurgu'],
      ...buttonDetails,
      ['href', 'string', 'Hedef sayfa veya belge'],
    ],
  ],
  [
    'CopyButton',
    basic,
    'copy',
    'Metni panoya kopyalar. Gerekirse elle kopyalama penceresi açar.',
    [
      ['text', 'string | () => string', 'Kopyalanacak içerik'],
      ['label', 'string', 'Varsayılan metin Kopyala'],
      ['disabled', 'boolean', 'Kopyalamayı geçici olarak kapatır'],
    ],
  ],
  [
    'Icon',
    basic,
    'component',
    'Lucide simgelerini ortak boyutlar ve çizgi kalınlığıyla gösterir.',
    [
      ['name', 'IconName', 'Simge adı'],
      [
        'size',
        'ControlSize | number',
        'Küçük 14, normal 16, büyük 20 px. Özel piksel değeri de verilebilir.',
      ],
      ['className', 'string', 'Ek CSS sınıfı'],
    ],
  ],
  [
    'InfoGrid',
    data,
    'layout-grid',
    'Kayıt alanlarını etiket ve değer çiftleri halinde sıralar.',
    [['items', '[string, ReactNode][]', 'Değeri boş olan çiftler gizlenir.']],
  ],
  [
    'Table',
    data,
    'table-2',
    'Rapor satırlarını ve toplamlarını gösterir.',
    [
      ['label', 'string', 'Erişilebilir tablo adı'],
      ['headers', 'ReactNode[]', 'Sütun başlıkları'],
      ['rows', 'ReactNode[][]', 'Veri hücreleri'],
      ['numeric', 'number[]', 'Sağa yaslanacak sütun indisleri'],
      ['totals', 'ReactNode[]', 'Toplam satırı'],
      ['empty', 'ReactNode', 'Boş durum içeriği'],
    ],
  ],
  [
    'Input',
    forms,
    'text-cursor-input',
    'Metin, tarih, e-posta veya sayı girişi alır.',
    [
      ['type', 'string', 'HTML input türü'],
      nativeSize,
      ['value / onChange', 'string / callback', 'Kontrollü giriş değeri ve olayı'],
      ...field,
    ],
  ],
  [
    'InputGroup',
    forms,
    'columns-3',
    'Ön eki veya birimi giriş alanıyla aynı çerçevede gösterir.',
    [
      ['children', 'Input', 'Etiket, boyut, değer, hata ve salt okunur durumu giriş alanına verilir.'],
      ['prefix / suffix', 'ReactNode', 'Alan başında veya sonunda sabit metin ya da ayrı bir kontrol.'],
      ['stretch', 'boolean', 'Açıldığında grup içinde bulunduğu satırın yüksekliğine uyar.'],
    ],
  ],
  [
    'Textarea',
    forms,
    'align-left',
    'Çok satırlı açıklama ve not girişi alır.',
    [['rows', 'number', 'Görünür satır sayısı'], ['maxLength', 'number', 'Karakter sınırı'], ...field],
  ],
  [
    'AutoGrowTextarea',
    forms,
    'align-left',
    'Tek satırdan başlar. Metin uzadıkça veya satıra sığmadığında büyür, kısalınca küçülür.',
    [
      ['size', 'ControlSize', 'Tek satır yüksekliği: ' + sizeHelp],
      ['value / onChange', 'string / callback', 'Kontrollü metin ve değişiklik olayı'],
      ['defaultValue', 'string', 'Kontrolsüz kullanım için başlangıç metni'],
      ['maxLength', 'number', 'Karakter sınırı'],
      ...field,
    ],
  ],
  [
    'Select',
    forms,
    'chevrons-up-down',
    'Sabit bir listeden tek değer seçer.',
    [
      ['options', 'Option[]', 'Metin, sayı veya [değer, etiket] listesi'],
      nativeSize,
      ['value / onChange', 'string / callback', 'Seçili değer ve olay'],
      ...field,
    ],
  ],
  [
    'Combobox',
    forms,
    'list-filter',
    'Yazarak arayın, Enter ile seçin. Esc veya odaktan çıkış, aramayı iptal edip seçimi korur.',
    [
      ['options', '[string, string][]', 'Kimlik ve görünen ad'],
      controlSize,
      fieldWidth,
      ['stretch', 'boolean', 'Alanı bulunduğu satırın yüksekliğine uydurur.'],
      ['value', 'string', 'Seçili kimlik'],
      ['onChange', '(id: string) => void', 'Seçilen kimliği bildirir'],
      [
        'allowCustomValue',
        'boolean',
        'Liste dışı değer girilebilir. Yazarken değişikliği iletir, Esc ile önceki değere döner.',
      ],
      ['inputMode', 'HTML inputMode', 'Örneğin oran girişlerinde decimal klavye açar.'],
      ['placeholder', 'string', 'Arama ipucu'],
      ['label', 'string', 'Alan etiketi'],
      ['name', 'string', 'Formda gönderilecek alanın adı'],
      ['disabled / required', 'boolean', 'Etkileşim ve zorunluluk durumu'],
      ['readOnly', 'boolean', 'Seçim değiştirilemez, değer form ile gönderilir.'],
      ['hint / error', 'ReactNode / string', 'Alanla ilişkilendirilen açıklama veya hata.'],
    ],
  ],
  [
    'Checkbox',
    forms,
    'square-check-big',
    'Tekli veya toplu seçim için onay kutusu sunar.',
    [
      ['label', 'ReactNode', 'Tıklanabilir etiket'],
      ['checked', 'boolean', 'Seçim durumu'],
      ['indeterminate', 'boolean', 'Kısmi seçim'],
      ['onChange', 'ChangeEventHandler', 'Seçim değişikliği'],
    ],
  ],
  [
    'SearchInput',
    forms,
    'search',
    'Arama simgesi ve temizleme kontrolü içeren alandır.',
    [
      ['label', 'string', 'Erişilebilir ad'],
      nativeSize,
      ['placeholder', 'string', 'Varsayılan ipucu Ara…'],
      ['value / onChange', 'string / callback', 'Arama metni ve olay'],
    ],
  ],
  [
    'DateRange',
    forms,
    'calendar-days',
    'Başlangıç ve bitiş tarihlerini birlikte doğrular.',
    [
      ['value', '{ from, to }', 'ISO tarihleri veya boş metin'],
      controlSize,
      ['onChange', '(range) => void', 'Her değişiklikte iki tarihi iletir'],
      ['labels', '[string, string]', 'Özel alan adları'],
      ['required', 'boolean', 'Bitiş tarihini zorunlu kılar'],
    ],
  ],
  [
    'DateRangePicker',
    forms,
    'calendar-days',
    'Hazır dönemlerden veya özel bir tarih aralığından seçim yapar.',
    [
      ['label', 'string', 'Tetikleyici düğmenin adı. Varsayılan: Tarih.'],
      [
        'value',
        'DateRangeSelection',
        'ISO biçiminde from, to ve isteğe bağlı period. Boş sınırlar tüm zamanları gösterir.',
      ],
      [
        'onChange',
        '(range: DateRangeSelection) => void',
        'Seçimde veya iş günü değişip hazır dönemin sınırları yenilendiğinde çalışır. Özel aralık sabit kalır.',
      ],
      getToday,
      ['labels', '[string, string]', 'Özel aralığın başlangıç ve bitiş etiketleri'],
      controlSize,
    ],
  ],
  [
    'Field',
    forms,
    'text-select',
    'Özel bir form kontrolünü etiket ve ipucuyla birleştirir.',
    [
      ['id', 'string', 'Kontrol id değeri ile eşleşmelidir'],
      ['children', 'ReactNode', 'Kontrol veya kontrol grubu'],
      ...field,
    ],
  ],
  [
    'PageHeader',
    nav,
    'panel-top',
    'Sayfa başlığıyla sık kullanılan eylemleri birleştirir.',
    [
      ['title', 'ReactNode', 'Sayfa adı'],
      ['actions', 'ReactNode', 'Başlık eylemleri'],
    ],
  ],
  [
    'Sidebar',
    nav,
    'panel-left-open',
    'Bağlantıları ve kayıt sayılarını tek bir kaydırılabilir menüde gruplandırır.',
    [
      ['label', 'string', 'Menüyü tanımlayan erişilebilir ad'],
      ['activeHref', 'string', 'Eşleşen bağlantıyı vurgular ve geçerli sayfa olarak işaretler.'],
      ['items', 'SidebarItem[]', 'Başlıksız bağlantılar grupların üstünde, verilen sırada yer alır.'],
      [
        'groups',
        'SidebarGroup[]',
        'Her grup bir başlık ve bağlantı listesi içerir. Boş gruplar gizlenir.',
      ],
      ['footer', '{ label, action? }', 'Durum metni ve isteğe bağlı eylem'],
      [
        'SidebarItem',
        '{ href, icon, label, count? }',
        'Benzersiz hedef, simge, etiket ve isteğe bağlı sayaç. Sıfır değeri gösterilir.',
      ],
      ['SidebarGroup', '{ title, items }', 'Benzersiz başlık ve sıralı SidebarItem listesi'],
    ],
  ],
  [
    'Breadcrumbs',
    nav,
    'chevron-right',
    'Geçerli sayfanın üst adımlarına bağlantı verir.',
    [['items', '{ label, href? }[]', 'Bağlantısız son öğe etkin sayfadır.']],
  ],
  [
    'Tabs',
    nav,
    'panels-top-left',
    'Aynı ekranın görünümleri arasında geçiş yapar.',
    [
      ['items', '{ value, label, icon?, disabled? }[]', 'Sekme listesi'],
      ['value', 'string', 'Etkin sekme'],
      ['label', 'string', 'Grubun erişilebilir adı'],
      ['onChange', '(value: string) => void', 'Seçilen görünümü bildirir'],
    ],
  ],
  [
    'Dropdown',
    nav,
    'list',
    'İlişkili eylemleri açılır menüde toplar.',
    [
      ['label', 'string', 'Menü düğmesinin adı'],
      [
        'items',
        'MenuItem[]',
        'Her öğeye bir href veya action verilir. checked ile seçili eylem işaretlenir.',
      ],
      ['icon', 'IconName', 'Düğme simgesi'],
      ['align', 'left | right', 'Menünün hizalandığı kenar'],
      ['children', 'ReactNode', 'Özel tetikleyici içeriği'],
    ],
  ],
  [
    'Pagination',
    nav,
    'chevrons-right',
    'Bir kayıt listesinin görünür aralığını değiştirir.',
    [
      ['page', 'number', 'İlk sayfa 1'],
      ['size', "number | 'all'", 'Sayfadaki kayıt sınırı. Varsayılan 25, all tüm kayıtları gösterir.'],
      [
        'sizes',
        'readonly number[]',
        'Sayısal seçenekler. Varsayılan 25, 50, 100; Tümü otomatik eklenir.',
      ],
      ['total', 'number', 'Toplam kayıt sayısı'],
      ['onChange', '(page: number) => void', 'Yeni sayfa numarası'],
      [
        'onSizeChange',
        '(size: PageSize) => void',
        'Verildiğinde sayfa boyutu seçicisini gösterir. Değişince ilk sayfaya dönün.',
      ],
    ],
  ],
  [
    'Modal',
    feedback,
    'panels-top-left',
    'Odağı diyalogda tutar ve Esc ile kapanır.',
    [
      ['open', 'boolean', 'Görünürlük'],
      ['title', 'ReactNode', 'Diyalog adı'],
      ['onClose', '() => void', 'Kapatma isteği'],
      ['footer', 'ReactNode', 'Alt eylemler'],
      ['wide', 'boolean', 'Geniş form düzeni'],
      ['children', 'ReactNode', 'Pencere içeriği'],
    ],
  ],
  [
    'Drawer',
    feedback,
    'panel-bottom',
    'Mobilde alttan, geniş ekranda sağdan veya soldan açılır. Başlığı açıldığı kenara doğru sürükleyerek kapatın.',
    [
      ['open', 'boolean', 'Panelin açık olup olmadığını belirler.'],
      ['title', 'ReactNode', 'Panelin görünür ve erişilebilir başlığı.'],
      [
        'side',
        'right | left | bottom',
        'Varsayılan sağ kenardır. 820 px ve altında her zaman alttan açılır.',
      ],
      [
        'onClose',
        '() => void',
        'Kapat düğmesi, Esc, dışarı tıklama veya sürükleme ile çağrılır. Kapatmak için open değerini false yapın.',
      ],
      ['children', 'ReactNode', 'Başlıktan bağımsız kaydırılabilen panel içeriği.'],
      ['footer', 'ReactNode', 'İçerik kaydırıldığında görünür kalan alt eylemler.'],
    ],
  ],
  [
    'Toast',
    feedback,
    'info',
    'İşlem sonucunu kısa bir bildirimle gösterir.',
    [
      ['children', 'ReactNode', 'Mesaj'],
      ['duration', 'number', 'Milisaniye. Varsayılan 3200, kalıcı bildirim için 0.'],
      ['onClose', '() => void', 'Süre sonu veya elle kapatma'],
    ],
  ],
  [
    'Alert',
    feedback,
    'circle-alert',
    'Form ve sayfa içinde kalıcı bir uyarı verir.',
    [
      ['tone', 'info | success | warning | danger', 'Mesajın önemi'],
      ['children', 'ReactNode', 'Mesaj içeriği'],
    ],
  ],
  [
    'EmptyState',
    feedback,
    'folder',
    'Boş listeyi açıklar ve ilk işlem için yol gösterir.',
    [
      ['title', 'ReactNode', 'Kısa başlık'],
      ['description', 'ReactNode', 'Ek açıklama'],
      ['action', 'ReactNode', 'İlgili eylem'],
      ['icon', 'IconName', 'Üst simge'],
    ],
  ],
  [
    'ReorderButtons',
    nav,
    'chevrons-up-down',
    'Liste öğesini yukarı veya aşağı taşır. Sınıra gelen yönü devre dışı bırakır.',
    [
      ['name', 'string', 'Taşınacak öğenin erişilebilir adı'],
      ['index', 'number', 'Sıfırdan başlayan sıra numarası'],
      ['length', 'number', 'Sıralanabilen öğe sayısı'],
      ['onMove', '(target: number) => void', 'Yeni sıra numarasıyla çağrılır'],
    ],
  ],
  [
    'Link',
    basic,
    'link',
    'Metin içinden bir sayfaya veya adrese bağlanır.',
    [
      ['href', 'string', 'Hedef adres'],
      ['target', 'string', 'Bağlantının açılacağı pencere'],
      ['children', 'ReactNode', 'Bağlantı metni'],
    ],
  ],
  [
    'Form',
    forms,
    'list-checks',
    'Form alanlarını bir araya getirir ve gönderimi yönetir.',
    [
      ['layout', 'vertical | fields', 'Alanları alt alta veya sütunlar halinde gösterir'],
      ['onSubmit', 'FormEventHandler', 'Doğrulamadan sonra formu işler'],
      ['autoComplete', 'on | off', 'Tarayıcıda otomatik doldurma'],
      ['children', 'ReactNode', 'Alanlar ve eylemler'],
    ],
  ],
  [
    'Grid',
    layout,
    'columns-2',
    'İçeriği ekran genişliğine uyum sağlayan sütunlara yerleştirir.',
    [
      [
        'variant',
        'columns | wrap | fields | stats | details | summary | document | pair | entry | settings | reports',
        'wrap, alanları kendi genişliklerinde yan yana dizer; sığmayanları alt satıra taşır.',
      ],
      ['children', 'ReactNode', 'Sütunlarda gösterilecek içerik'],
    ],
  ],
  [
    'Stack',
    layout,
    'list',
    'İlgili alanları veya eylemleri ortak aralıklarla sıralar.',
    [
      [
        'variant',
        'vertical | actions | fields | filters | between | toolbar | inline',
        'Öğe yönü, hizası ve aralığı',
      ],
      ['children', 'ReactNode', 'Sıralanacak içerik'],
    ],
  ],
  ...financial,
  ...workflows,
  ...additions,
]

// Load each variant from the same file as its copyable example.
const variants: Partial<Record<PublicName, [string, string][]>> = {
  Button: [
    ['ButtonSizes', 'Boyutlar'],
    ['ButtonLoading', 'Yükleniyor'],
  ],
  Card: [['CardTable', 'Tablolu kart']],
  DataTable: [
    ['DataTableActions', 'Toplu işlemler'],
    ['DataTableColumns', 'Sütun düzeni'],
    ['DataTableEmpty', 'Boş liste'],
  ],
  Input: [
    ['InputStates', 'Alan durumları'],
    ['InputSizes', 'Boyutlar'],
    ['InputWidths', 'Alan genişlikleri'],
  ],
  InputGroup: [['InputGroupInvoice', 'Fatura satırı']],
  Modal: [['ModalConfirm', 'Silme onayı']],
  Drawer: [['DrawerLeft', 'Soldan açılan panel']],
  Checkbox: [['CheckboxGroup', 'Grup seçimi']],
  Sidebar: [['SidebarFlat', 'Grupsuz menü']],
}
type Preview = ComponentType<{ narrow?: boolean }>
const previews = import.meta.glob<Preview>(['./examples/*.tsx', './variants/*.tsx'], {
  eager: true,
  import: 'default',
})
const sources = import.meta.glob<string>(['./examples/*.tsx', './variants/*.tsx'], {
  eager: true,
  query: '?raw',
  import: 'default',
})
function example(path: string) {
  return {
    Example: previews[path],
    code: sources[path].trim(),
  }
}
export const entries = definitions.map(([name, group, icon, summary, props]) => {
  const standard = example('./examples/' + name + '.tsx')
  const samples = [
    { key: '', label: 'Temel kullanım', ...standard },
    ...(variants[name] || []).map(([key, label]) => ({
      key,
      label,
      ...example('./variants/' + key + '.tsx'),
    })),
  ]
  return { name, group, icon, summary, props, samples, ...standard }
})
export type LibraryEntry = (typeof entries)[number]
