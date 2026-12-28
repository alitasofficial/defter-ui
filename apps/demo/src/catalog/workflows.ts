import type { Definition } from './registry'

const group = 'Operasyon'
const dialog: Definition[4] = [
  ['open', 'boolean', 'Pencereyi gösterir.'],
  ['title', 'ReactNode', 'Pencerenin erişilebilir başlığı.'],
  ['onClose', '() => void', 'Vazgeç, kapat veya Esc ile kapatma isteği.'],
  ['cancelLabel', 'string', 'Varsayılan metin Vazgeç.'],
  ['loading', 'boolean', 'İşlem sürerken ikinci kez onaylamayı engeller.'],
]

export const workflows: Definition[] = [
  [
    'EditableRows',
    group,
    'list-checks',
    'Satır ekler, düzenler ve siler. Alt + ↑ / ↓ ile aynı alanda satır değiştirir.',
    [
      ['label', 'string', 'Satır grubunun erişilebilir adı.'],
      ['rows', 'readonly T[]', 'Düzenlenen kayıtlar.'],
      ['rowKey', '(row: T) => string | number', 'Her kaydın değişmeyen, benzersiz kimliği.'],
      [
        'createRow',
        '() => T',
        'Yeni kimlikle bir kayıt oluşturur. Ctrl veya ⌘ + Enter ile de çağrılır.',
      ],
      [
        'renderRow',
        '(row, { index, update }) => ReactNode',
        'Alanları çizer. update yeni satırın tamamını alır.',
      ],
      ['onChange', '(rows: T[]) => void', 'Değişen listeyi uygulamaya iletir.'],
      ['addLabel', 'string', 'Varsayılan metin Satır ekle.'],
      ['minRows', 'number', 'Bu sayıya gelindiğinde silmeyi kapatır. Varsayılan 0.'],
    ],
  ],
  [
    'FilterBar',
    group,
    'list-filter',
    'Filtreleri bir formda toplar ve uygulamadan önce doğrular.',
    [
      ['label', 'string', 'Filtre formunun erişilebilir adı.'],
      ['children', 'ReactNode', 'Filtre alanları. FormData ile okumak için name verin.'],
      ['onApply', 'FormEventHandler', 'Uygula veya Enter ile çağrılır. Sayfa yenilenmez.'],
      ['onReset', '() => void', 'Temizle düğmesini gösterir. Kontrollü alanları burada sıfırlayın.'],
      ['applyLabel / resetLabel', 'string', 'Varsayılan metinler Uygula ve Temizle.'],
      ['loading', 'boolean', 'Filtreler uygulanırken eylemleri kapatır.'],
    ],
  ],
  [
    'FormDialog',
    group,
    'file-pen-line',
    'Doğrulanan bir formu kaydetme ve vazgeçme seçenekleriyle açar.',
    [
      ...dialog,
      ['children', 'ReactNode', 'Form alanları. İkinci bir form eklemeyin.'],
      [
        'onSubmit',
        'FormEventHandler',
        'Geçerli formu gönderir. Başarılı işlemden sonra open değerini kapatın.',
      ],
      ['submitLabel', 'string', 'Varsayılan metin Kaydet.'],
      ['wide', 'boolean', 'Geniş pencere düzeni.'],
    ],
  ],
  [
    'FieldWithAction',
    group,
    'text-cursor-input',
    'Giriş alanını yanındaki işlemle birlikte etiketler ve hata mesajına bağlar.',
    [
      ['label', 'ReactNode', 'Giriş alanının etiketi.'],
      ['action', 'ReactNode', 'Alanın yanındaki düğme veya bağlantı.'],
      ['hint / error', 'ReactNode / string', 'Hata varsa ipucunun yerini alır.'],
      [
        'value / onChange',
        'Input props',
        'Giriş değeri ve değişiklik olayı. Diğer Input özelliklerini de alır.',
      ],
    ],
  ],
  [
    'SplitButton',
    group,
    'chevron-down',
    'Ana eylemi ve alternatiflerini iki bitişik düğmede sunar.',
    [
      ['label / onClick', 'string / () => void', 'Ana düğmenin adı ve işlemi.'],
      ['menuLabel', 'string', 'Alternatifleri açan düğmenin erişilebilir adı.'],
      ['items', 'MenuItem[]', 'Menü seçenekleri. Boşsa menü düğmesi devre dışı kalır.'],
      ['icon', 'IconName', 'Ana düğmenin simgesi.'],
      ['variant', 'default | primary | danger', 'İki düğmenin ortak görünümü. Varsayılan primary.'],
      ['size', 'ControlSize', 'İki düğmenin ortak boyutu.'],
      ['disabled / loading', 'boolean', 'Her iki düğmeyi de devre dışı bırakır.'],
    ],
  ],
  [
    'ConfirmDialog',
    group,
    'circle-alert',
    'İşlem öncesinde onay ister. İlk odağı Vazgeç düğmesine verir.',
    [
      ...dialog,
      ['children', 'ReactNode', 'İşlemin sonucunu açıklayan içerik.'],
      ['onConfirm', '() => void', 'Onayı uygulamaya iletir. İşlem bitince open değerini kapatın.'],
      ['confirmLabel', 'string', 'Varsayılan metin Onayla.'],
      ['danger', 'boolean', 'Geri alınması zor işlemlerde onay düğmesini kırmızı gösterir.'],
    ],
  ],
  [
    'Skeleton',
    group,
    'loader-circle',
    'Veri yüklenirken içeriğin yerini tutar ve yükleme durumunu bildirir.',
    [
      ['label', 'string', 'Ekran okuyucuya bildirilen durum. Varsayılan Yükleniyor…'],
      ['lines', 'number', 'Yer tutucu satır sayısı. Varsayılan 3.'],
    ],
  ],
]
