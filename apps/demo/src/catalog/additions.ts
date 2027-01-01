import type { Definition } from './registry'

const summary = {
  DefterProvider: 'Tema, yoğunluk, dil ve varsayılanları tek bir React alt ağacına uygular.',
  RadioGroup: 'Birbirini dışlayan birkaç seçeneği aynı anda gösterir.',
  Switch: 'İki durum arasında anında geçiş yapılan ayarlar için kullanılır.',
  MultiSelect: 'Etiketleri arama ve çoklu seçimle bir arada yönetin.',
  Popover: 'Tetikleyiciye bağlı, etkileşimli ve küçük bir içerik alanı açar.',
  Tooltip: 'Odak ve imleçle açılan kısa, etkileşimsiz bir açıklama sağlar.',
  PeriodPicker: 'Ay, çeyrek, takvim yılı ve işletmeye özgü dönemleri tek bir kimlikle seçer.',
  FileInput: 'Tarayıcıdan tek veya birden fazla dosya seçtirir.',
  PasswordInput: 'Gizli giriş ile görünür metin arasında geçiş yapar.',
  Accordion: 'Birbiriyle ilişkili ayrıntıları başlıklar altında toplar.',
  Progress: 'İşin tamamlanan bölümünü veya belirsiz bekleme durumunu gösterir.',
  VisuallyHidden: 'Görsel hiyerarşiyi değiştirmeden yardımcı teknolojiye ek metin sağlar.',
  NumberText: 'Hassas ondalık metni yerel ayırıcılarla, rakam kaybetmeden gösterir.',
}
const meta: Record<keyof typeof summary, [string, Definition[2], Definition[4]]> = {
  DefterProvider: [
    'Temel',
    'palette',
    [
      ['density / defaultDensity', 'classic | wide', 'Kontrollü veya başlangıç yoğunluğu'],
      ['theme', 'DefterTheme', 'Anlamsal renkler, gölgeler, yazı ve yarıçaplar'],
      ['locale / messages', 'string / Record', 'Dil ve uygulama metinleri'],
      ['defaults', 'DefterDefaults', 'Alt bileşenlerin yerel varsayılanları'],
    ],
  ],
  RadioGroup: [
    'Formlar',
    'circle-check',
    [
      ['name', 'string', 'Aynı gruptaki seçeneklerin form adı'],
      ['options', 'ChoiceOption[]', 'Değer, açıklama ve kullanılabilirlik'],
      ['value / defaultValue', 'string', 'Tek seçimin kimliği'],
    ],
  ],
  Switch: [
    'Formlar',
    'toggle-left',
    [
      ['label', 'ReactNode', 'Ayarın sabit adı'],
      ['checked / defaultChecked', 'boolean', 'Güncel veya başlangıç durumu'],
    ],
  ],
  MultiSelect: [
    'Formlar',
    'layers',
    [
      ['options', 'ChoiceOption[]', 'Aranacak seçenekler'],
      ['value', 'string[]', 'Seçim kimlikleri'],
      ['onChange', '(values) => void', 'Yeni seçim dizisi'],
    ],
  ],
  Popover: [
    'Geri bildirim',
    'panel-bottom',
    [
      ['target', 'ReactElement', 'Odak ve olayları ileten tetikleyici'],
      ['label', 'string', 'Açılır bölgenin adı'],
      ['opened / onChange', 'boolean / function', 'Kontrollü görünürlük'],
    ],
  ],
  Tooltip: [
    'Geri bildirim',
    'circle-help',
    [
      ['label', 'string', 'Odak veya işaretçi ile gösterilen ek açıklama'],
      ['openDelay', 'number', 'Gecikme (ms)'],
    ],
  ],
  PeriodPicker: [
    'Formlar',
    'calendar-days',
    [
      ['year', 'number', 'Takvim yılının ay, çeyrek ve yılları'],
      ['periods', 'Period[]', 'Uygulamanın tarih aralıkları'],
      ['onChange', '(id, period) => void', 'Kimlik ve seçilen dönem'],
    ],
  ],
  FileInput: [
    'Formlar',
    'file-input',
    [
      ['accept', 'string', 'Tarayıcının dosya önerisi, güvenlik denetimi değildir'],
      ['multiple', 'boolean', 'Birden fazla dosya seçimi'],
    ],
  ],
  PasswordInput: [
    'Formlar',
    'lock-keyhole',
    [
      ['label', 'ReactNode', 'Alan adı'],
      ['autoComplete', 'string', 'Örnek: new-password veya current-password'],
    ],
  ],
  Accordion: [
    'Yerleşim',
    'chevrons-up-down',
    [
      ['items', 'AccordionItem[]', 'Kimlik, başlık ve içerik'],
      ['multiple', 'boolean', 'Birden fazla bölüm açık kalabilir'],
    ],
  ],
  Progress: [
    'Geri bildirim',
    'chart-column',
    [
      ['label', 'string', 'İşlemin adı'],
      ['value / max', 'number', 'İlerleme ve üst sınır. Belirsiz durumda value vermeyin.'],
    ],
  ],
  NumberText: [
    'Finans',
    'percent',
    [
      ['value', 'string | number | null', 'Yerel olmayan ondalık metin veya sayı'],
      ['minimumFractionDigits', 'number', 'Gösterilecek en az ondalık basamak'],
    ],
  ],
  VisuallyHidden: [
    'Temel',
    'eye',
    [['children', 'ReactNode', 'Yardımcı teknolojiye okunacak açıklama']],
  ],
}
export const additions: Definition[] = (Object.keys(meta) as Array<keyof typeof meta>).map((name) => {
  const [group, icon, props] = meta[name]
  return [name, group, icon, summary[name], props]
})
