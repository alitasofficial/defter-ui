import type { Definition } from './registry'

const fields: Definition[4] = [
  ['value', 'string', 'Düzenlenen metin. Yazarken boş veya eksik değerleri de saklayın.'],
  ['label / hint', 'ReactNode', 'Etiket ve alan açıklaması'],
  ['error', 'string', 'Uygulamanın doğrulama mesajı'],
  ['size', 'ControlSize', 'small: 24 px, default: 27 px, large: 36 px'],
  ['fieldWidth', 'FieldWidth', 'small: 200 px, medium: 416 px. Birim dahildir; dar alanda küçülür.'],
  ['required / disabled / readOnly', 'boolean', 'Zorunlu, devre dışı veya salt okunur alan'],
]
const numbers: Definition[4] = [
  ...fields,
  [
    'onChange',
    '(text: string, value: number | null) => void',
    'Ham metni ve geçerli sayıyı iletir. Boş veya geçersizse sayı null olur. Salt okunursa gerekli değildir.',
  ],
  ['precision', 'number', 'En fazla ondalık basamak sayısı. Fazlası yuvarlanmaz, hata gösterilir.'],
  ['min / max', 'number', 'İsteğe bağlı alt ve üst sınırlar. Değer sınıra zorlanmaz.'],
  ['showUnit', 'boolean', 'Birimi gösterir. Sütun başlığında zaten varsa false kullanın.'],
  ['stretch', 'boolean', 'Kontrolü satır yüksekliğine genişletir. Varsayılan olarak kapalıdır.'],
]

export const financial: Definition[] = [
  [
    'DecimalInput',
    'Finans',
    'text-cursor-input',
    'Türkçe sayı girişi. Nokta binlik, virgül ondalık ayırıcıdır.',
    [...numbers, ['unit', 'ReactNode', 'İsteğe bağlı birim. Varsayılan hassasiyet 2 basamaktır.']],
  ],
  [
    'MoneyInput',
    'Finans',
    'wallet',
    'Tutarı para birimiyle birlikte düzenler. Varsayılan hassasiyet 2 basamaktır.',
    [
      ...numbers,
      ['currency', 'string', 'Para birimi kodu. Varsayılan TRY.'],
      [
        'currencyDisplay',
        'symbol | code',
        'TRY için varsayılan ₺, code seçilirse TRY gösterilir. Diğer kodlar olduğu gibi yazılır.',
      ],
    ],
  ],
  [
    'AmountText',
    'Finans',
    'coins',
    'Tutarları Türkçe ayırıcılarla ve aynı genişlikte rakamlarla gösterir.',
    [
      ['value', 'number', 'Geçersiz sayılarda uzun çizgi gösterir.'],
      ['currency', 'string', 'Varsayılan TRY. Başka bir para birimi kodu da yazabilirsiniz.'],
      [
        'format',
        '(value: number) => string',
        'Uygulamaya özgü gösterim. Para birimi dahil tüm metni üretir.',
      ],
      ['className', 'string', 'Yerleşim için ek CSS sınıfı'],
    ],
  ],
  [
    'QuantityInput',
    'Finans',
    'ruler',
    'Miktarı birimiyle gösterir. Varsayılan hassasiyet 6 basamaktır.',
    [...numbers, ['unit', 'ReactNode', 'Örneğin adet, m³, kg veya düzenlenebilir bir birim alanı.']],
  ],
  [
    'PercentageInput',
    'Finans',
    'percent',
    'Oranı yüzde olarak düzenler. 12,5 değeri 12,5 olarak iletilir, 100’e bölünmez.',
    numbers,
  ],
  [
    'DateInput',
    'Finans',
    'calendar-days',
    'GGAAYYYY, GG.AA.YYYY veya ISO tarihi kabul eder. Altı haneli girişte yıl 20YY olarak okunur.',
    [
      ...fields,
      [
        'onChange',
        '(text: string, iso: string | null) => void',
        'Metni ve geçerliyse YYYY-AA-GG tarihini iletir. Çıkışta metin GG.AA.YYYY olur.',
      ],
      ['min / max', 'string', 'YYYY-AA-GG biçiminde en erken ve en geç tarih'],
      ['showToday', 'boolean', 'Yerel tarihi giren Bugün düğmesi. Varsayılan açık.'],
    ],
  ],
]
