export const guide = {
  Button: {
    category: 'Temeller',
    summary: 'Ekleme, sıfırlama veya kaydetme gibi bir işlemi başlatır.',
    keyboard:
      'Tab ile odaklanın, Enter veya Boşluk ile çalıştırın. Yalnız simge varsa aria-label verin.',
    note: 'Varsayılan type="button" formu göndermez. Gönderim için type="submit", işlem sürerken loading kullanın.',
  },
  Icon: {
    category: 'Temeller',
    summary: 'Bir eylemi veya durumu metnin yanında simgeyle anlatır.',
    keyboard:
      'Simge ekran okuyucudan gizlidir. Anlamı düğme metninde veya düğmenin erişilebilir adında verin.',
    note: 'name için iconNames listesinden seçim yapın. size bir boyut adı veya piksel sayısı olabilir.',
  },
  Badge: {
    category: 'Temeller',
    summary: 'Kısa bir durum veya sınıflandırma etiketi gösterir.',
    keyboard: 'Rozet odak almaz. Durumu yalnız renkle değil, “Hazır” gibi açık bir metinle de belirtin.',
    note: 'tone görünümü değiştirir. Kullanıcıdan işlem bekliyorsanız rozet yerine Button kullanın.',
  },
  CopyButton: {
    category: 'Temeller',
    summary: 'Bir kodu veya metni panoya kopyalar. Pano erişimi yoksa elle kopyalama alanı açar.',
    keyboard:
      'Düğmeyi Enter ile çalıştırın. Elle kopyalama penceresinde seçili metni Ctrl+C veya ⌘C ile alın.',
    note: 'text bir metin veya metin döndüren işlev olabilir. Boş içerikte disabled kullanın.',
  },
  SplitButton: {
    category: 'Temeller',
    summary: 'Sık kullanılan eylemi doğrudan, alternatiflerini yanındaki menüde sunar.',
    keyboard:
      'Tab ile ana düğmeden menü düğmesine geçin. Aşağı okla açın, Enter ile seçin, Escape ile kapatın.',
    note: 'Ana işlem onClick ile çalışır. Alternatifleri items içine ekleyin ve ok düğmesine ayrı bir menuLabel verin.',
  },
  Field: {
    category: 'Formlar',
    summary: 'Bir kontrolün etiketi, ipucu, zorunluluğu ve hata metnini tek yerde toplar.',
    keyboard:
      'Etikete tıklamak ana kontrolü odaklar. Hata varsa ekran okuyucuya ipucu yerine hata metni iletilir.',
    note: 'label ve id değerlerini Field üzerinde tutun. İçteki kontrole ikinci bir etiket veya farklı bir id vermeyin.',
  },
  Input: {
    category: 'Formlar',
    summary: 'Kısa bir adı, kodu veya başka bir tek satırlık değeri düzenler.',
    keyboard: 'Tab ile alana geçin. label kalıcı adı sağlar; placeholder tek başına etiket değildir.',
    note: 'Kontrollü kullanımda value ile birlikte onChange içindeki event.target.value değerini saklayın.',
  },
  InputGroup: {
    category: 'Formlar',
    summary: 'Bir metin alanına sabit ön ek veya son ek bağlar.',
    keyboard:
      'Odak metin alanında kalır. Ekran okuyucu prefix ve suffix metinlerini alanın açıklaması olarak alır.',
    note: 'Tek bir Input yerleştirin. Sabit ekler value içine girmez; tam değeri gerektiğinde kendiniz birleştirin.',
  },
  Textarea: {
    category: 'Formlar',
    summary: 'Metni birden çok satırda, belirlediğiniz başlangıç yüksekliğinde düzenler.',
    keyboard: 'Enter satır ekler, Tab sonraki kontrole geçer. İçeriğin amacını label ile açıklayın.',
    note: 'İlk yüksekliği rows ile, uzunluğu maxLength ile belirleyin. Kendiliğinden büyümesi için AutoGrowTextarea kullanın.',
  },
  AutoGrowTextarea: {
    category: 'Formlar',
    summary: 'İçeriğe göre büyüyüp küçülen çok satırlı bir not alanı sunar.',
    keyboard: 'Enter ile yeni satır ekleyin; satırları sildikçe alan aynı odakla küçülür.',
    note: 'rows almaz. Başlangıç boyutu için size, satırın tümünü kullanmak için full verin.',
  },
  Select: {
    category: 'Formlar',
    summary: 'Kısa bir seçenek listesinden tarayıcının kendi seçim alanıyla değer alır.',
    keyboard: 'Tab ile odaklanın. Ok tuşlarıyla seçenek değiştirin veya seçeneğin ilk harfini yazın.',
    note: 'options içinde [değer, etiket] çiftleri kullanabilirsiniz. Sayısal seçeneklerde bile event.target.value metindir.',
  },
  Checkbox: {
    category: 'Formlar',
    summary: 'Bağımsız bir tercihi açıp kapatır veya bir grubun kısmi seçimini gösterir.',
    keyboard: 'Etikete tıklayın ya da Tab ile kutuya gelip Boşluk tuşuna basın.',
    note: 'Seçimi event.target.checked ile okuyun. indeterminate kısmi seçimi gösterir, checked değerini değiştirmez.',
  },
  SearchInput: {
    category: 'Formlar',
    summary: 'Yazdıkça bir listedeki eşleşmeleri bulmak için arama metni alır.',
    keyboard:
      'Tab ile odaklanın. Arama kapsamını label ile adlandırın ve değişen sonucu kısa bir çıktı olarak duyurun.',
    note: 'Aramayı bileşen yapmaz. onChange ile sorguyu alın; Türkçe eşleştirme için iki tarafı da norm ile karşılaştırın.',
  },
  Combobox: {
    category: 'Formlar',
    summary: 'Metinle daralttığınız seçeneklerden birini seçmenizi sağlar.',
    keyboard: 'Yukarı ve aşağı oklarla gezin, Enter ile seçin, Escape ile listeyi kapatın.',
    note: 'options içindeki çiftlerin ilk öğesi kimlik, ikincisi etikettir. onChange olay değil, seçilen kimliği veya boş metni verir.',
  },
  Form: {
    category: 'Formlar',
    summary: 'İlgili alanları tek bir gönderim ve doğrulama akışında birleştirir.',
    keyboard:
      'Tek satırlı bir alanda Enter veya gönder düğmesi formu gönderir. required boş gönderimi engeller.',
    note: 'Gönder düğmesine type="submit" verin. Sayfada kalmak için onSubmit içinde preventDefault çağırın.',
  },
  FieldWithAction: {
    category: 'Formlar',
    summary: 'Tek satırlık alanın yanına temizleme gibi doğrudan bir yardımcı eylem yerleştirir.',
    keyboard:
      'Tab ile alandan eyleme geçin. Değer temizlenince ref ile yazma odağını alana döndürebilirsiniz.',
    note: 'action bir React öğesidir. label ana alanı adlandırır; eyleme kendi açıklayıcı metnini verin.',
  },
  DecimalInput: {
    category: 'Finans',
    summary: 'Ondalık girişi kullanıcının yazdığı metin ve ayrıştırılan sayı olarak izler.',
    keyboard:
      'Türkçe biçimde virgülle kesir girin. Tab ile ayrıldığınızda geçersiz girişe bağlı hatayı kontrol edin.',
    note: 'precision kesir basamağı sınırıdır. onChange(text, parsed) içinde metni koruyun; null ile sıfırı ayırın.',
  },
  MoneyInput: {
    category: 'Finans',
    summary: 'Para birimi ve kesir basamağı sınırıyla tutar girişi sağlar.',
    keyboard:
      'Para birimi alanla ilişkilidir. Birimi yazmadan tutarı girin, Tab ile çıkarken doğrulamayı kontrol edin.',
    note: 'onDecimalChange içindeki text taslaktır. normalized yalnız geçerli girişte noktalı ondalık metin verir; boş veya hatalı girişte null olur.',
  },
  QuantityInput: {
    category: 'Finans',
    summary: 'Miktarı ölçü birimiyle birlikte alır ve izin verilen hassasiyeti denetler.',
    keyboard: 'Birim alanın yanında okunur; yalnız sayıyı yazın. Tab ile çıkınca varsa hata gösterilir.',
    note: 'unit yalnız etikettir, birim dönüşümü yapmaz. precision varsayılan olarak 6’dır; daha az basamak gerekiyorsa sınırı düşürün.',
  },
  PercentageInput: {
    category: 'Finans',
    summary: 'Oran girişini yüzde işareti ve istediğiniz sınırlarla gösterir.',
    keyboard:
      'Yüzde işaretini yazmadan sayıyı girin. Tab ile çıkınca sınır hatası alanla ilişkilendirilir.',
    note: 'Yüzde 25 için sayısal sonuç 25 olur. 0–100 aralığı gerekiyorsa min ve max değerlerini açıkça belirtin.',
  },
  AmountText: {
    category: 'Finans',
    summary: 'Bir tutarı para birimi, basamak grupları ve kesirleriyle okunur biçimde gösterir.',
    keyboard:
      'Odak almayan bir metindir. İndirimi veya farkı yalnız renkle değil, açıklayıcı bir etiketle de belirtin.',
    note: 'value için sayı veya “-1234.50” gibi noktalı ondalık metin kullanın. Yerel giriş taslağını doğrudan vermeyin.',
  },
  DateInput: {
    category: 'Tarihler',
    summary: 'Takvimde geçerli bir günü metin olarak alır ve ISO tarihini verir.',
    keyboard:
      'Türkçe biçimde GG.AA.YYYY yazın veya Bugün düğmesini kullanın. Tab ile çıkınca geçerli kısa giriş biçimlenir.',
    note: 'onChange(text, iso) içinde ham metni saklayın. Geçersiz veya sınır dışındaki tarihte iso değeri null olur.',
  },
  DateRange: {
    category: 'Tarihler',
    summary: 'Başlangıç ve bitiş günlerini iki doğal tarih alanında düzenler.',
    keyboard: 'Tab ile iki tarih arasında geçin. Bitiş daha erkense hata bitiş alanına bağlanır.',
    note: 'value içindeki from ve to değerleri YYYY-MM-DD veya boş metindir. İki ucu da zorunlu yapmak için required kullanın.',
  },
  DateRangePicker: {
    category: 'Tarihler',
    summary: 'Hazır bir dönem seçtirir veya özel tarih aralığı için kısa bir form açar.',
    keyboard:
      'Aşağı okla menüyü açın, Enter ile seçin. Özel aralığı uygulamadan çıkmak için Escape kullanın.',
    note: 'onChange sonucunu period ile birlikte saklayın. Göreli dönemler takvimle ilerler, özel aralık sabit kalır.',
  },
  Table: {
    category: 'Veri',
    summary: 'Sabit satırları sütun başlıklarıyla gösterir. Toplam satırını ayrıca verebilirsiniz.',
    keyboard:
      'Tab ile tablo bölgesine geçin. Dar alanda yatay kaydırın; label tabloya erişilebilir ad verir.',
    note: 'numeric sıfırdan başlayan sütun indislerini alır. totals değerlerini bileşen hesaplamaz.',
  },
  DataTable: {
    category: 'Veri',
    summary:
      'Satırlarda arama, sıralama, seçim ve sayfalama sunar. Seçim yaptığınızda özet seçili kayıtları gösterir.',
    keyboard:
      'Tab ile başlık düğmesine gelip Enter ile sıralayın. Boşluk ile satır veya sayfa seçimini değiştirin.',
    note: 'rowKey benzersiz ve sabit olmalı. Burada klasör adları değişmez; adlar düzenlenebiliyorsa kalıcı bir kimlik kullanın.',
  },
  EditableRows: {
    category: 'Veri',
    summary: 'Tekrarlanan satırlara veri girmenizi, satır ekleyip silmenizi sağlar.',
    keyboard:
      'Ctrl+Enter veya ⌘Enter satır ekler. enterNavigation açıkken Enter ve Shift+Enter alan değiştirir.',
    note: 'rowKey sabit kalmalıdır. Çok hücreli yapıştırma için columns içindeki paste tanımlarını aynı anahtarlı cell çağrılarıyla eşleyin.',
  },
  FilterBar: {
    category: 'Veri',
    summary: 'Filtreleri tek adımda uygular veya temizler.',
    keyboard:
      'Tab ile filtreleri ve düğmeleri dolaşın. Uygula ya da Temizle düğmesini Enter ile çalıştırın.',
    note: 'Taslakla uygulanmış filtreyi ayırın. onApply ile taslağı uygulayın, onReset içinde iki durumu da temizleyin.',
  },
  ReorderButtons: {
    category: 'Veri',
    summary: 'Sürükleme gerektirmeden bir öğeyi bir konum yukarı veya aşağı taşır.',
    keyboard:
      'Tab ile yön düğmesine gelin, Enter veya Boşluk ile taşıyın. name hangi öğenin taşınacağını belirtir.',
    note: 'index sıfırdan başlar. onMove yön yerine hedef indisi verir; listeyi yeni sırayla güncelleyin.',
  },
  Modal: {
    category: 'Katmanlar',
    summary: 'Kısa bir açıklamayı veya görevi sayfa üzerinde odaklı bir pencerede sunar.',
    keyboard:
      'Tab ile pencere içinde dolaşın. Escape kapatma isteği gönderir; kapanınca odak açan denetime döner.',
    note: 'open durumunu onClose içinde kapatın. İlk odağı belirlemek için hedef denetime data-focus verin.',
  },
  Drawer: {
    category: 'Katmanlar',
    summary: 'Ayrıntıları bir yan panelde, dar ekranda ise alttan açılan panelde sunar.',
    keyboard: 'Tab panelin içindeki kontrolleri dolaşır. Escape veya Kapat düğmesiyle geri dönün.',
    note: 'side geniş ekrandaki yönü belirler. Kapanış geçişi için bileşeni kaldırmak yerine open değerini false yapın.',
  },
  FormDialog: {
    category: 'Katmanlar',
    summary: 'Kısa bir düzenlemeyi sayfadan ayrılmadan, kendi formuyla tamamlatır.',
    keyboard: 'Enter formu gönderir. Escape kapatmayı ister; açılışta ilk uygun alana odaklanılır.',
    note: 'İçine ikinci bir Form koymayın. onSubmit içinde yalnız başarıdan sonra kapatın; taslağın nasıl korunacağını onClose ile belirleyin.',
  },
  ConfirmDialog: {
    category: 'Katmanlar',
    summary: 'Etkisi önemli bir işlemden önce sonucunu açıklar ve onay ister.',
    keyboard: 'İlk odak iptal düğmesindedir. Tab ile onaya geçin veya Escape ile işlemden vazgeçin.',
    note: 'İşlemi yalnız onConfirm içinde çalıştırın. confirmLabel “Arşive taşı” gibi sonucu belirten bir fiil olsun.',
  },
  Dropdown: {
    category: 'Katmanlar',
    summary: 'Bir düğmeden açılan menüde komutları veya bağlantıları toplar.',
    keyboard: 'Aşağı okla açın. Oklar, Home ve End ile gezin; Enter ile seçin veya Escape ile kapatın.',
    note: 'Her items öğesinde işlem için action, gezinme için href kullanın. checked seçili durumu belirtir.',
  },
  Link: {
    category: 'Gezinme',
    summary: 'Metin içinde bir hedefe gider veya indirme bağlantısı sunar.',
    keyboard:
      'Tab ile odaklanın ve Enter ile açın. Bağlantı metni hedefi veya indirilecek dosyayı açıklasın.',
    note: 'href gerçek hedefi belirtir. download verilen bağlantılarda NavigationContext devreye girmez.',
  },
  LinkButton: {
    category: 'Gezinme',
    summary: 'Önemli bir hedefe giden bağlantıyı düğme görünümünde sunar.',
    keyboard: 'Bağlantı olduğu için Tab ile odaklanın ve Enter ile açın.',
    note: 'Gezinme için href, işlem için Button kullanın. Örnekte NavigationContext yerel yolları sayfadan ayrılmadan işler.',
  },
  Breadcrumbs: {
    category: 'Gezinme',
    summary: 'Bulunduğunuz konumu ve üst düzeylere dönüş yolunu gösterir.',
    keyboard:
      'Tab ile üst düzey bağlantılarda gezin, Enter ile açın. Geçerli öğe aria-current ile işaretlenir.',
    note: 'items dizisini kökten geçerli konuma sıralayın. Yalnız son öğeyi href vermeden bırakın.',
  },
  Tabs: {
    category: 'Gezinme',
    summary: 'Aynı alandaki ilişkili görünümler arasında geçiş yaptırır.',
    keyboard:
      'Sol ve sağ oklar etkin seçimi değiştirir. Home ilk, End son kullanılabilir seçeneğe geçer.',
    note: 'İçeriği items içindeki panel alanına verin. Böylece sekme ve panel ilişkilendirilir; seçimi value ve onChange ile yönetin.',
  },
  Pagination: {
    category: 'Gezinme',
    summary: 'Uzun bir listenin görünür aralığını ve sayfa boyutunu değiştirir.',
    keyboard:
      'Tab ile sayfa boyutuna ve yön düğmelerine gidin. Görünür kayıt aralığı değişince duyurulur.',
    note: 'page 1 ile başlar. Boyut değişince ilk sayfaya dönün; size değeri sayı veya tüm kayıtlar için “all” olabilir.',
  },
  Sidebar: {
    category: 'Gezinme',
    summary: 'Bölümleri, grupları ve sayaçları bir yan menüde birleştirir.',
    keyboard:
      'Tab ile bağlantıları dolaşın, Enter ile açın. Geçerli bağlantı aria-current ile belirtilir.',
    note: 'activeHref öğenin href değeriyle birebir eşleşmelidir. Grupları groups, tekil bağlantıları items ile verin.',
  },
  HeaderSearch: {
    category: 'Gezinme',
    summary: 'Üst çubukta kısayol ipucuyla birlikte bir arama alanı gösterir.',
    keyboard:
      'Bu örnekte Ctrl+K veya ⌘K alanı odaklar ve metni seçer. Erişilebilir adı aria-label ile verin.',
    note: 'Kısayolu etkinleştirmek için useSearchShortcut sonucunu ref olarak bağlayın. Aynı belgede tek kısayol sahibi kullanın.',
  },
  Brand: {
    category: 'Gezinme',
    summary: 'Uygulama adını ve simgesini üst çubukta yan yana gösterir.',
    keyboard:
      'Logo dekoratiftir; okunabilir ad name değerinden gelir. Gezinme gerekiyorsa bileşeni bir Link içine alın.',
    note: 'logo geçerli bir görsel adresi olmalıdır. Varsayılan /defter.svg dosyası sunucunuzda yoksa kendi adresinizi verin.',
  },
  DisplayModeMenu: {
    category: 'Gezinme',
    summary: 'Klasik ve Ferah görünüm arasında seçim yaptırır.',
    keyboard: 'Aşağı okla menüyü açın, oklarla gezin ve Enter ile seçin. Escape seçim yapmadan kapatır.',
    note: 'mode ve setMode değerlerini aynı duruma bağlayın. Yalnız bir alanı etkilemek için o alandaki DefterProvider bileşenine density verin.',
  },
  EmptyState: {
    category: 'Geri bildirim',
    summary: 'Boş sonuç için neden ve uygulanabilir bir sonraki adım gösterir.',
    keyboard:
      'Tab ile önerilen eyleme geçin. Eylem ekrandan kalkıyorsa odağı arama gibi ilgili bir kontrole döndürün.',
    note: 'title durumu, description çözümü açıklar. action ile aramayı temizleme gibi bir çıkış sunun.',
  },
  Alert: {
    category: 'Geri bildirim',
    summary: 'Kalıcı bir uyarıyı, hatayı veya bilgi notunu ilgili içeriğin yanında gösterir.',
    keyboard: 'Odak taşımaz. tone="danger" acil uyarı, diğer tonlar durum mesajı olarak duyurulur.',
    note: 'Önemli sonucu metinle açıklayın. Tek alana ait bir hatayı ayrıca alanın error özelliğine bağlayın.',
  },
  Toast: {
    category: 'Geri bildirim',
    summary: 'Tamamlanmış bir eylemi kısa bir bildirimle doğrular.',
    keyboard: 'Bildirim odağı almadan durum olarak duyurulur. Kapatma düğmesine Tab ile ulaşılabilir.',
    note: 'duration milisaniye cinsindendir; 0 otomatik kapanmayı kapatır. onClose içinde bildirimi kaldırın.',
  },
  Skeleton: {
    category: 'Geri bildirim',
    summary: 'İçerik beklenirken yükleme alanını yer tutucu satırlarla gösterir.',
    keyboard: 'Yer tutucular odak almaz. label ile hangi içeriğin yüklendiğini açıklayın.',
    note: 'lines satır sayısını belirler. Yükleme bittiğinde yer tutucuyu sonuç veya hata mesajıyla değiştirin.',
  },
  Card: {
    category: 'Yerleşim',
    summary: 'İlgili içeriği, başlık ve isteğe bağlı eylemlerle bir kartta toplar.',
    keyboard: 'Kartın kendisi odak almaz. Tab ile içindeki bağlantı ve düğmelere geçin.',
    note: 'title başlığı, extra yanındaki içeriği, footer alt bölümü oluşturur. İç boşluğu kaldırmak için padded={false} kullanın.',
  },
  StatCard: {
    category: 'Yerleşim',
    summary: 'Tek bir ölçüyü kısa bir etiket ve vurgulu değerle özetler.',
    keyboard:
      'href olmadan düz içeriktir. href verilirse kartın tamamı Tab ile odaklanan bir bağlantı olur.',
    note: 'label ölçünün anlamını, value değerini verir. Farklı birimler varsa birimi açıkça yazın.',
  },
  InfoGrid: {
    category: 'Yerleşim',
    summary: 'Bir kaydın özelliklerini ad ve değer çiftleriyle gösterir.',
    keyboard: 'Ekran okuyucu başlıkları ve karşılıklarını bir açıklama listesi olarak okur.',
    note: 'items içine [başlık, değer] çiftleri verin. null, undefined, false ve boş metin gizlenir; sayısal sıfır korunur.',
  },
  PageHeader: {
    category: 'Yerleşim',
    summary: 'Sayfanın ana başlığını ve o sayfaya ait eylemleri aynı satırda toplar.',
    keyboard: 'title bir h1 üretir. Başlıkla gezinmeyi kolaylaştırmak için sayfanın ana konusunu yazın.',
    note: 'actions içine ilgili düğmeleri yerleştirin. title içinde yeniden h1 kullanmayın.',
  },
  Grid: {
    category: 'Yerleşim',
    summary: 'İlişkili alan veya kartları seçilen sütun düzenine yerleştirir.',
    keyboard:
      'Tab sırası kaynak kodundaki sırayı izler. Alanları dar ekranda da anlamlı kalacak sırada yazın.',
    note: 'variant="wrap" alanları yer kalmayınca alt satıra geçirir. Alan genişliğini her kontrolde fieldWidth ile belirleyin.',
  },
  Stack: {
    category: 'Yerleşim',
    summary: 'İçeriği düzenli aralıklarla dikey dizer veya bir eylem grubunda toplar.',
    keyboard: 'Yerleşim odağı değiştirmez. Düğmeleri beklenen Tab sırasıyla ekleyin.',
    note: 'Varsayılan düzen dikeydir. Yatay düğme grubu için variant="actions" kullanın.',
  },
  Frame: {
    category: 'Yerleşim',
    summary: 'Üst çubuğu, yan menüyü ve ana içeriği duyarlı bir uygulama düzeninde birleştirir.',
    keyboard:
      'Dar ekranda Menü düğmesini açınca odak seçili bağlantıya gider. Escape menüyü kapatıp odağı düğmeye döndürür.',
    note: 'sidebar için Sidebar özelliklerini verin. Gezinme gerçekleşince navigationKey değerini değiştirin ve sayfada tek bir Frame kullanın.',
  },
} as const
