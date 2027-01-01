export const guide = {
  DefterProvider: {
    category: 'Temeller',
    summary: 'Tema, yoğunluk, dil ve varsayılanları tek bir React alt ağacına uygular.',
    keyboard: 'Kapsam değiştiğinde bileşenleri yeniden oluşturmaz; girdi odağı korunur.',
    note: 'density kontrollü, defaultDensity yerel başlangıç değeridir. İç kapsam belirtilmeyen tercihleri dışarıdan alır.',
  },
  RadioGroup: {
    category: 'Formlar',
    summary: 'Birbirini dışlayan birkaç seçeneği aynı anda gösterir.',
    keyboard: 'Tab gruba gelir; oklar işaretli seçimi değiştirir, kapalı seçenekleri atlar.',
    note: 'Aynı formdaki her gruba benzersiz bir name verin. Boş seçimi sıfır ile karıştırmayın.',
  },
  Switch: {
    category: 'Formlar',
    summary: 'İki durum arasında anında geçiş yapılan ayarlar için kullanılır.',
    keyboard: 'Odaklandığında Boşluk durumu değiştirir. Etiket konumdan bağımsız kalır.',
    note: 'Onay ve sözleşme kutuları için Checkbox kullanın.',
  },
  MultiSelect: {
    category: 'Formlar',
    summary: 'Etiketleri arama ve çoklu seçimle bir arada yönetin.',
    keyboard:
      'Oklarla gezin, Enter ile seçin ve Escape ile listeyi kapatın. Boş aramada Backspace son seçimi kaldırır.',
    note: 'Her anahtar bir kez seçilir. Form gönderiminde aynı name altındaki tüm değerleri getAll ile okuyun.',
  },
  Popover: {
    category: 'Katmanlar',
    summary: 'Tetikleyiciye bağlı, etkileşimli ve küçük bir içerik alanı açar.',
    keyboard: 'Açılınca ilk denetim odaklanır. Escape içeriği kapatır ve çağırana döner.',
    note: 'Tetikleyicinin ref ve olayları gerçek denetime aktarması gerekir. Karar gerektiren işlemler için Modal tercih edin.',
  },
  Tooltip: {
    category: 'Katmanlar',
    summary: 'Odak ve imleçle açılan kısa, etkileşimsiz bir açıklama sağlar.',
    keyboard: 'Tab ile hedefe gelin; Escape açıklamayı kapatır.',
    note: 'Erişilebilir ad yerine kullanmayın. Dokunmatik kullanıcılar için önemli bilgiyi daima görünür tutun.',
  },
  PeriodPicker: {
    category: 'Tarihler',
    summary: 'Ay, çeyrek, takvim yılı ve işletmeye özgü dönemleri tek bir kimlikle seçer.',
    keyboard: 'Standart seçim kutusunun ok ve yazıyla arama davranışını kullanır.',
    note: 'year açıkça verilir. Dönem sınırları ISO günlerdir; mali takvimi tüketici sağlar.',
  },
  FileInput: {
    category: 'Formlar',
    summary: 'Tarayıcıdan tek veya birden fazla dosya seçtirir.',
    keyboard: 'Seçim düğmesi klavye ile açılır; temizleme sonrasında odak dosya alanına döner.',
    note: 'accept bir güvenlik kontrolü değildir. Dosya türü ve boyutunu sunucuda doğrulayın.',
  },
  PasswordInput: {
    category: 'Formlar',
    summary: 'Gizli giriş ile görünür metin arasında geçiş yapar.',
    keyboard: 'Tab ile gösterme düğmesine, Enter veya Boşluk ile görünürlük ayarına ulaşın.',
    note: 'Parola değerini günlük ve bildirimlere koymayın. Gerçek formlarda doğru autoComplete değerini verin.',
  },
  Accordion: {
    category: 'Yerleşim',
    summary: 'Birbiriyle ilişkili ayrıntıları başlıklar altında toplar.',
    keyboard: 'Enter ve Boşluk etkin bölümü açıp kapatır.',
    note: 'Açık bölümün value anahtarı sabit kalmalıdır. Birden fazla bölüm için multiple kullanın.',
  },
  Progress: {
    category: 'Geri bildirim',
    summary: 'İşin tamamlanan bölümünü veya belirsiz bekleme durumunu gösterir.',
    keyboard: 'Yerel progress öğesi erişilebilir ad ve ilerleme bilgisini sağlar, Tab sırasına girmez.',
    note: 'Yüzde bilinmiyorsa değer uydurmayın; value vermeyin.',
  },
  VisuallyHidden: {
    category: 'Temeller',
    summary: 'Görsel hiyerarşiyi değiştirmeden yardımcı teknolojiye ek metin sağlar.',
    keyboard: 'Metin erişilebilir ada katılır, kendisi odaklanabilir bir öğe değildir.',
    note: 'Görünmesi gereken bir hatayı veya etkileşimli kontrolü gizlemek için kullanmayın.',
  },
  NumberText: {
    category: 'Finans',
    summary: 'Hassas ondalık metni yerel ayırıcılarla, rakam kaybetmeden gösterir.',
    keyboard: 'Statik sayı Tab sırasına girmez. Negatifliği yalnız renkle belirtmeyin.',
    note: 'Metin girişi normalleştirilmiş biçimdedir: 1234.50. Para birimi için AmountText kullanın.',
  },
}
