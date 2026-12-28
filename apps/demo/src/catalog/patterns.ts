import type { LibraryEntry } from './registry'

type ComponentName = LibraryEntry['name']
type ScreenPattern = {
  key: string
  label: string
  purpose: string
  steps: [title: string, rule: string, components: ComponentName[]][]
  preview: { title: string; component: ComponentName; example?: string }
  demo: { label: string; href: string; task: string }
}

// These are composition guides, not exports of the UI package. Reuse the catalog's live examples.
export const patterns: ScreenPattern[] = [
  {
    key: 'Liste',
    label: 'Liste',
    purpose:
      'Bir kaydı bulmak, sonuçları karşılaştırmak veya seçili kayıtlar üzerinde işlem yapmak için kullanın.',
    steps: [
      [
        'Sayfa başlığı',
        'Başlıkta kayıt türünü belirtin. “Yeni …” eylemini sağa yerleştirin.',
        ['PageHeader', 'LinkButton'],
      ],
      [
        'Arama ve filtreler',
        'Aramayı ve filtreleri tablonun üstünde tutun. Seçime bağlı işlemleri yalnızca satır seçildiğinde gösterin.',
        ['DataTable', 'FilterBar'],
      ],
      [
        'Sonuçlar',
        'Özeti filtrelenmiş kayıtlardan hesaplayın. Detaydan dönünce arama, sıralama, sayfa ve sekmeyi koruyun.',
        ['AmountText', 'Pagination'],
      ],
    ],
    preview: { title: 'Sütun düzeni', component: 'DataTable', example: 'DataTableColumns' },
    demo: {
      label: 'Carileri aç',
      href: '/cariler',
      task: 'Bir cari arayın, detayını açın ve geri dönün. Aynı arama ve sonuçlar görünmeli.',
    },
  },
  {
    key: 'TanimFormu',
    label: 'Tanım formu',
    purpose:
      'Cari, ürün veya hesap gibi kalıcı bir kaydın bilgilerini girmek ve düzenlemek için kullanın.',
    steps: [
      [
        'Başlık ve dönüş',
        'Başlıkta yeni kayıt ile düzenlemeyi ayırın. Sağ üstteki “Geri” kullanıcıyı geldiği yere götürsün.',
        ['PageHeader', 'LinkButton'],
      ],
      [
        'Alan grupları',
        'İlgili alanları kart içinde alt alta dizin. Yalnızca ilişkili iki kısa alanı yan yana koyun. Dar ekranda satırı bölün.',
        ['Card', 'Grid', 'AutoGrowTextarea'],
      ],
      [
        'Kayıt',
        'Eylemleri son kartın dışında sol alta dizin: “Oluştur”, gerekiyorsa “Oluştur ve yeni”, ardından “İptal”. Düzenlemede “Güncelle” kullanın. Hata varsa taslağı koruyun.',
        ['Form', 'Stack', 'Button'],
      ],
    ],
    preview: { title: 'Alan genişlikleri', component: 'Input', example: 'InputWidths' },
    demo: {
      label: 'Yeni cariyi aç',
      href: '/cariler/new',
      task: 'Fatura adresine birkaç satır yazın. Alan metinle büyümeli, metni silince küçülmeli.',
    },
  },
  {
    key: 'FinansalIslem',
    label: 'Finansal işlem',
    purpose:
      'Fatura, tahsilat veya virman gibi parasal sonuç doğuran bir işlemi kaydetmek için kullanın.',
    steps: [
      [
        'Belge ve taraflar',
        'Önce tarih ve referansı, ardından ilgili cari veya hesabı gösterin. Hesap bilinmiyorsa kullanıcı adına seçim yapmayın.',
        ['DateInput', 'Combobox'],
      ],
      [
        'Kalemler ve tutarlar',
        'Miktar, fiyat ve oranı birimleriyle gösterin. Geçersiz girişi sıfıra çevirmeyin veya sessizce yuvarlamayın.',
        ['QuantityInput', 'MoneyInput', 'PercentageInput'],
      ],
      [
        'Etki ve onay',
        'Kayıt eyleminden önce toplamı veya bakiye değişimini gösterin. Hatada girişi koruyun ve aynı işlemin iki defa kaydedilmesini önleyin.',
        ['AmountText', 'Alert', 'Button'],
      ],
    ],
    preview: { title: 'Fatura satırı', component: 'InputGroup', example: 'InputGroupInvoice' },
    demo: {
      label: 'Yeni satış faturasını aç',
      href: '/sales-invoices/new',
      task: 'Miktarı veya birim fiyatı değiştirin. Kaydetmeden önce satır ve belge toplamlarını karşılaştırın.',
    },
  },
  {
    key: 'Detay',
    label: 'Detay',
    purpose:
      'Tek bir kaydın durumunu anlamak, ilişkili hareketleri incelemek ve bir sonraki işlemi başlatmak için kullanın.',
    steps: [
      [
        'Kayıt ve eylemler',
        'Başlıkta kaydı tanımlayın ve en olası eylemi öne çıkarın. Örneğin açık faturada “Tahsil et” görünür, “Sil” ise “Diğer işlemler” altında olur.',
        ['PageHeader', 'Button', 'Dropdown'],
      ],
      [
        'Özet',
        'Karar için gereken güncel değerleri ayrıntılardan önce gösterin. Fatura toplamı ile kalan tutarı ayırın.',
        ['StatCard', 'InfoGrid'],
      ],
      [
        'Bağlı hareketler',
        'İlişkili kayıtları özetin altında gösterin. Bir işlemden vazgeçilince başlangıçtaki kayda dönün.',
        ['Card', 'Table', 'Link'],
      ],
    ],
    preview: { title: 'Bağlı kayıtlar', component: 'Card', example: 'CardTable' },
    demo: {
      label: 'Fatura listesini aç',
      href: '/sales-invoices',
      task: 'Listeden açık bir faturaya girin. “Tahsil et” ile işlemi başlatıp “İptal” ile aynı faturaya dönün.',
    },
  },
  {
    key: 'Ayar',
    label: 'Ayar',
    purpose:
      'Bir tercihin neyi etkileyeceğini göstermek ve değişiklikleri birlikte uygulamak için kullanın.',
    steps: [
      [
        'Kapsam',
        'Ayarın hangi şirketi veya görünümü etkilediğini belirtin. Aynı amaca hizmet eden seçenekleri gruplayın.',
        ['PageHeader', 'Card'],
      ],
      [
        'Taslak',
        'Sıra ve görünürlük gibi tercihleri değiştirmeye izin verin. Aynı taslağın sekmeleri arasında geçmek kayıt yapmamalı.',
        ['Tabs', 'Checkbox', 'ReorderButtons'],
      ],
      [
        'Onay',
        'Kalıcı ayar için “Kaydet”, menü düzeni için “Uygula” kullanın. Başarıyı yalnızca değişiklik kaydedildiğinde bildirin.',
        ['Button', 'Toast'],
      ],
    ],
    preview: { title: 'Sıralama', component: 'ReorderButtons' },
    demo: {
      label: 'Menü sırasını aç',
      href: '/modules?tab=order',
      task: 'Bir öğeyi taşıyın. “Uygula” seçilmeden önce yan menüdeki sıra değişmemeli.',
    },
  },
]
