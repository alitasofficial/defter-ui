import * as Papers from './papers'
import * as CariMoves from './moves'
import * as Timber from './timber'
import * as TradePlus from './trade'
import * as InvPlus from './inventory'
import * as LocalPlus from './records'
import { today, calc, rnd } from './values'
// Kurgusal örnek işletme. Her çağrı yeni, bağımsız tablolar oluşturur.
export const seedTables = (() => {
  const pad = (n, width = 3) => String(n).padStart(width, '0')
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10)
  const shift = (date, days) => iso(Date.parse(date) + days * 86400000)

  return (companyName) => {
    const now = today()
    const [year, month, day] = now.split('-').map(Number)
    const tables = {}
    // 0..2: önceki üç ay, 3: bu ayın bugüne kadarki kısmı.
    const at = (m, fraction) => {
      const first = Date.UTC(year, month - 4 + m, 1)
      const last = m === 3 ? day : new Date(Date.UTC(year, month - 3 + m, 0)).getUTCDate()
      return iso(first + Math.round(fraction * (last - 1)) * 86400000)
    }
    const start = at(0, 0)
    const back = (days) => shift(start, -days)
    const card = (table, prefix, data) =>
      (tables[table] = data.map(([name, date, amount, description], i) => ({
        id: prefix.toLowerCase() + pad(i + 1),
        code: prefix + '-' + pad(i + 1),
        name,
        date,
        amount,
        description,
      })))

    const parties = (tables.cariler = [
      ['Gökavlu Yapı Ltd. Şti.', 'gokavlu', 18400, 180000],
      ['Koruçatı İnşaat A.Ş.', 'korucati', 0, 160000],
      ['Narçizgi Seramik Uygulama', 'narcizgi', 6400, 120000],
      ['Poyrazkat Cephe Sistemleri', 'poyrazkat', 0, 130000],
      ['Ilgınova Dekorasyon', 'ilginova', 3200, 95000],
      ['Sedefkemer İç Mimarlık', 'sedefkemer', 0, 110000],
      ['Yeşilyamaç Peyzaj Atölyesi', 'yesilyamac', 0, 135000],
      ['Sarıardıç Ahşap Yapılar', 'sariardic', 7500, 150000],
      ['Duruocak Tadilat', 'duruocak', 0, 85000],
      ['Buzçam Orman Ürünleri', 'buzcam', -14200, 90000],
      ['Yelkovan Bağlantı Elemanları', 'yelkovan', 0, 85000],
      ['Taşpınar Agrega ve Tuğla', 'taspinar', -7800, 125000],
      ['Mavieşik Seramik Sanayi', 'maviesik', 0, 0],
      ['Sarpkoza Yalıtım', 'sarpkoza', -5100, 0],
      ['Mercaniz Boya Kimya', 'mercaniz', 0, 0],
      ['Kuzeykemer Alçı ve Profil', 'kuzeykemer', 0, 0],
      ['Kavakdoku Levha Sanayi', 'kavakdoku', -3500, 0],
    ].map(([name, alias, opening, limit], i) => {
      const billing =
        ['Çınarlık', 'Akgöl', 'Güntepe', 'Yoncalı'][i % 4] +
        ' Mah. ' +
        (24 + i) +
        '. Sok. No: ' +
        (5 + i * 2) +
        ', Örnekşehir'
      const shipping =
        i < 9
          ? 'Ustalar Sitesi, ' + (i + 1) + '. Blok, Teslim Kapısı ' + ((i % 3) + 1) + ', Örnekşehir'
          : billing
      return {
        id: 'cr' + pad(i + 1),
        code: 'CR-' + pad(i + 1),
        name,
        email: alias + '@example.com',
        billing,
        shipping,
        phone: '0 (000) 555 01 ' + pad(i + 1, 2),
        limit,
        opening,
      }
    }))
    const accounts = (tables['bank-and-cash-accounts'] = [
      ['Ufuk Bankası · Ticari', 'Banka', 258400],
      ['Çınar Bankası · Vadesiz', 'Banka', 119750],
      ['Mağaza Kasası', 'Kasa', 28500],
      ['Ufuk Bankası · POS', 'Banka', 12200],
    ].map(([name, type, opening], i) => ({
      id: 'bk' + pad(i + 1),
      code: (type === 'Kasa' ? 'KS-' : 'BN-') + pad(i + 1),
      name,
      type,
      opening,
    })))
    const stock = (tables['inventory-items'] = [
      ['KAB-101', 'Portland çimento 42,5 R · 50 kg', 'Torba', 199, 139, 280],
      ['KAB-102', 'Yatay delikli tuğla · 13,5 cm', 'Adet', 10.25, 7.1, 3400],
      ['KAB-103', 'Yıkanmış sıva kumu · 0–4 mm', 'm³', 815, 530, 24],
      ['AHS-201', 'Çam kereste · 5 × 10 cm', 'm³', 13400, 9075, 8.5],
      ['AHS-202', 'Silinmiş ladin lata · 4 × 6 cm', 'm³', 14950, 10150, 5.4],
      ['HIR-301', 'İnşaat çivisi · 10 cm', 'kg', 78, 51.5, 140],
      ['SER-401', 'Esnek seramik yapıştırıcısı · 25 kg', 'Torba', 315, 203, 160],
      ['SER-402', 'Gri derz dolgusu · 5 kg', 'Paket', 122, 84, 60],
      ['SER-403', 'Mat zemin seramiği · 60 × 60 cm', 'm²', 535, 356, 115.2],
      ['YAL-501', 'XPS ısı yalıtım levhası · 5 cm', 'm²', 202, 132, 272],
      ['HIR-302', 'Mantolama dübeli · 12 cm', 'Adet', 4.65, 2.95, 2200],
      ['YAL-502', 'Donatı filesi · 50 m²', 'Top', 1120, 814, 22],
      ['YAL-503', 'Kumlu membran · 3 mm / 10 m²', 'Rulo', 1320, 874, 36],
      ['BOY-601', 'Geçiş astarı · 15 L', 'Kova', 920, 610, 28],
      ['BOY-602', 'Silikonlu iç cephe boyası · 15 L', 'Kova', 1920, 1290, 52],
      ['ALC-701', 'Alçı levha · 120 × 250 cm', 'Adet', 360, 244, 148],
      ['ALC-702', 'Galvanizli tavan C profili · 3 m', 'Adet', 136, 91, 190],
      ['HIR-303', 'Alçıpan vidası · 3,5 × 25 mm / 1.000 adet', 'Kutu', 176, 121, 54],
      ['AHS-203', 'Film kaplı kontrplak · 18 mm', 'Levha', 1750, 1140, 42],
      ['AHS-204', 'OSB 3 levha · 11 mm', 'Levha', 790, 524, 80],
      ['AHS-205', 'Çam çatı tahtası · 2,5 × 12 cm', 'm³', 12450, 8460, 5.25],
      ['AHS-206', 'Ahşap sevkiyat paleti · 80 × 120 cm', 'Adet', 475, 310, 38],
      ['HIR-304', 'Şeffaf silikon · 280 ml', 'Kartuş', 132, 92, 80],
      ['ALC-703', 'Saten alçı · 25 kg', 'Torba', 164, 111, 95],
      ['HIR-305', 'Poliüretan montaj köpüğü · 750 ml', 'Adet', 197, 138, 72],
    ].map(([code, name, unit, price, cost, opening], i) => ({
      id: 'st' + pad(i + 1),
      code,
      name,
      unit,
      price,
      cost,
      opening,
      tax: 20,
    })))

    const projects = card('projects', 'PR', [
      ['Kırlangıç Evleri', back(45), 320000, 'A ve B blok kaba yapı malzemeleri'],
      ['Kozalak Bungalovları', back(12), 295000, 'Ahşap taşıyıcılar ve çatı kaplaması'],
      ['Kıyı Çarşısı', back(36), 240000, 'Ortak alan döşeme ve tavan işleri'],
      ['Yamaç Apartmanı', back(8), 190000, 'Dış cephe yenileme ve yalıtım'],
      ['Erguvan Ofisleri', back(19), 225000, 'İç mekân boya ve bölme duvar işleri'],
      ['Söğütlü Bahçe', back(21), 180000, 'Pergola ve açık alan düzenlemesi'],
    ])
    const staff = card('employees', 'PS', [
      ['Deniz Örnekay', back(370), 35200, 'Mağaza sorumlusu'],
      ['Ekin Yelizi', back(215), 31800, 'Depo ve sevkiyat'],
      ['Arda Çamışık', back(128), 33000, 'Satış ve proje takibi'],
    ])
    const fixed = card('fixed-assets', 'DV', [
      ['Elektrikli istif makinesi', back(390), 186000, 'Merkez depo · 1,5 ton'],
      ['Panel kesim tezgâhı', back(204), 84000, 'Ahşap atölyesi'],
      ['Mağaza bilgisayarı', back(132), 36000, 'Satış bankosu'],
    ])
    const intangible = card('intangible-assets', 'MD', [
      ['Depo yönetim yazılımı', back(213), 28800, 'Barkod ve raf takibi'],
      ['Teknik çizim lisansı', back(144), 43200, 'Proje birimi'],
    ])
    card('investments', 'YT', [
      ['Kısa vadeli fon', back(68), 42000, 'İşletme nakit rezervi'],
      ['Yapı kooperatifi payı', back(210), 25000, 'Tedarik ortaklığı'],
    ])
    card('capital-accounts', 'SR', [
      ['Kurucu ortak payı', back(500), 550000, 'Ödenmiş sermaye'],
      ['İkinci ortak payı', back(500), 350000, 'Ödenmiş sermaye'],
    ])
    card('special-accounts', 'OH', [
      ['Depo kira depozitosu', back(410), 26500, 'Merkez depo teminatı'],
      ['İade edilebilir ambalajlar', back(35), 3850, 'Sevkiyat kasaları depozitosu'],
    ])
    card('folders', 'KL', [
      ['Tedarikçi sözleşmeleri', back(110), 0, 'Çerçeve anlaşmalar ve fiyat listeleri'],
      ['Şantiye teslim tutanakları', back(44), 0, 'Proje bazlı teslim belgeleri'],
      ['Garanti belgeleri', back(32), 0, 'Makine ve ekipman dosyaları'],
    ])

    // İşlem kimlikleri, belge numaralarından ve tarih sıralamasından bağımsızdır.
    const prefixes = {
      'sales-invoices': 'SF',
      'purchase-invoices': 'AF',
      'sales-quotes': 'STK',
      'purchase-quotes': 'ATK',
      'sales-orders': 'SS',
      'purchase-orders': 'AS',
      'credit-notes': 'SI',
      'debit-notes': 'AI',
      'delivery-notes': 'SIR',
      'goods-receipts': 'MK',
      'inventory-transfers': 'STV',
      'inventory-write-offs': 'SD',
      'production-orders': 'UE',
      receipts: 'TH',
      payments: 'OD',
      'inter-account-transfers': 'HV',
      'journal-entries': 'YF',
      payslips: 'BR',
      'expense-claims': 'MB',
      'late-payment-fees': 'VF',
      'withholding-tax-receipts': 'VK',
      'billable-time': 'ZS',
      'depreciation-entries': 'AM',
      'amortization-entries': 'IT',
      'bank-reconciliations': 'BM',
    }
    const add = (table, date, description, fields) => {
      const records = tables[table] || (tables[table] = [])
      const id = prefixes[table].toLowerCase() + pad(records.length + 1)
      const record = { id, date, description, ...fields }
      records.push(record)
      return record
    }
    const line = (index, qty, purchase, discount = 0, tax = stock[index].tax) => {
      const s = stock[index]
      return {
        item: s.id,
        description: s.name,
        qty,
        unit: s.unit,
        price: purchase ? s.cost : s.price,
        discount,
        tax,
      }
    }
    const trade = (table, date, description, lines, fields = {}, sourceTable = '', source = null) =>
      add(table, date, description, {
        due: date,
        party: '',
        project: '',
        ...fields,
        lines: lines.map((l) => ({ ...l })),
        ...calc(lines),
        sourceTable,
        source: source ? source.id : '',
      })

    // Cari, proje, açıklama, [ürün, baz miktar] çiftleri. Son üç alıcı aynı zamanda tedarikçi.
    const sales = [
      [
        0,
        0,
        'Temel ve duvar malzemeleri',
        [
          [0, 100],
          [1, 1600],
          [2, 9.5],
        ],
      ],
      [
        1,
        1,
        'Taşıyıcı çatı karkası',
        [
          [3, 3.25],
          [4, 0.65],
          [5, 25],
        ],
      ],
      [
        2,
        2,
        'Zemin döşeme seti',
        [
          [8, 57.6],
          [6, 28],
          [7, 14],
        ],
      ],
      [
        3,
        3,
        'Cephe mantolama malzemeleri',
        [
          [9, 165],
          [10, 850],
          [11, 4],
        ],
      ],
      [
        4,
        4,
        'İç cephe boya uygulaması',
        [
          [14, 14],
          [13, 6],
          [23, 18],
        ],
      ],
      [
        5,
        2,
        'Asma tavan ve bağlantı parçaları',
        [
          [15, 65],
          [16, 78],
          [17, 8],
        ],
      ],
      [
        6,
        5,
        'Pergola dikmeleri ve üst örtü',
        [
          [4, 1.75],
          [20, 1.15],
          [5, 16],
        ],
      ],
      [
        7,
        1,
        'Çatı kaplama ve su yalıtımı',
        [
          [19, 34],
          [12, 12],
          [24, 8],
        ],
      ],
      [
        8,
        null,
        'Tadilat sarf malzemeleri',
        [
          [6, 30],
          [7, 12],
          [22, 32],
          [24, 22],
          [23, 15],
        ],
      ],
      [
        9,
        null,
        'Atölye bakım malzemeleri',
        [
          [14, 6],
          [13, 3],
          [17, 20],
        ],
      ],
      [
        10,
        null,
        'Depo bölme levhaları',
        [
          [18, 12],
          [19, 5],
        ],
      ],
      [
        11,
        null,
        'Sevkiyat paleti ve kalıp malzemesi',
        [
          [21, 28],
          [18, 5],
          [3, 0.55],
        ],
      ],
    ]
    const purchases = [
      [
        9,
        1,
        'Fırınlanmış kereste alımı',
        [
          [3, 4.8],
          [4, 2.4],
          [20, 1.2],
        ],
      ],
      [
        10,
        null,
        'Bağlantı elemanları ve sarf ikmali',
        [
          [5, 52],
          [17, 30],
          [10, 850],
          [22, 32],
          [24, 30],
        ],
      ],
      [
        11,
        0,
        'Kaba yapı malzemesi alımı',
        [
          [0, 105],
          [1, 1650],
          [2, 10],
        ],
      ],
      [
        12,
        2,
        'Seramik, yapıştırıcı ve derz alımı',
        [
          [8, 57.6],
          [6, 60],
          [7, 28],
        ],
      ],
      [
        13,
        3,
        'Yalıtım levhası ve membran alımı',
        [
          [9, 165],
          [11, 4],
          [12, 12],
        ],
      ],
      [
        14,
        4,
        'Boya ve astar ikmali',
        [
          [14, 20],
          [13, 9],
        ],
      ],
      [
        15,
        2,
        'Alçı levha ve profil ikmali',
        [
          [15, 68],
          [16, 80],
          [23, 35],
        ],
      ],
      [
        16,
        null,
        'Kontrplak ve OSB alımı',
        [
          [18, 18],
          [19, 40],
        ],
      ],
    ]
    const batches = ['1. parti', '2. parti', '3. parti', '4. parti']
    const bundle = (purchase, index, m) => {
      const [c, p, label, pairs] = (purchase ? purchases : sales)[index]
      const factor = [0.85, 1, 1.15, 1.05][(m + index) % 4]
      const lines = pairs.map(([key, qty], j) => {
        const step = key === 8 ? 1.44 : key === 9 ? 0.75 : stock[key].unit === 'm³' ? 0.005 : 1
        const scaled = Number((Math.round((qty * factor) / step) * step).toFixed(3))
        return line(key, scaled, purchase, !purchase && j === 0 ? [0, 2, 0, 3, 5][(index + m) % 5] : 0)
      })
      return { label, fields: { party: parties[c].id, project: p == null ? '' : projects[p].id }, lines }
    }

    // Ödenen yüzdeler. İadeler ve kesintiler tam kapatılmamış belgelere aittir.
    const collectionRates = [
      [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
      [100, 60, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
      [100, 100, 100, 50, 100, 65, 100, 100, 100, 0, 100, 100],
      [50, 100, 40, 0, 100, 0, 60, 0, 100, 0, 0, 0],
    ]
    const paymentRates = [
      [100, 100, 100, 100, 100, 100, 100, 100],
      [100, 100, 100, 100, 75, 100, 100, 100],
      [100, 100, 60, 100, 100, 100, 100, 0],
      [60, 100, 0, 45, 0, 100, 0, 0],
    ]
    const pending = []
    const invoices = [[], []]
    for (let m = 0; m < 4; m++) {
      for (const purchase of [false, true]) {
        const side = purchase ? 'purchase' : 'sales'
        const records = purchase ? purchases : sales
        const quotes = side + '-quotes',
          orders = side + '-orders',
          bills = side + '-invoices'
        const shipments = purchase ? 'goods-receipts' : 'delivery-notes'
        const group = (invoices[Number(purchase)][m] = [])
        records.forEach((_, i) => {
          const { label, fields, lines } = bundle(purchase, i, m)
          const desc = label + ' · ' + batches[m]
          const date = at(m, (i + 1) / records.length)
          const rate = (purchase ? paymentRates : collectionRates)[m][i]
          const term = purchase ? [30, 7, 15, 30][i % 4] : [15, 30, 21, 14, 10, 21][i % 6]
          let src,
            srcTable = ''
          if ((m + i) % 2 === 0) {
            const quoteDay = shift(date, -6)
            const quote = trade(quotes, quoteDay, desc, lines, { ...fields, due: shift(quoteDay, 15) })
            src = trade(orders, shift(date, -3), desc, lines, { ...fields, due: date }, quotes, quote)
            srcTable = orders
          }
          if ((i + m) % 3 !== 2) {
            src = trade(shipments, date, desc, lines, fields, srcTable, src)
            srcTable = shipments
          }
          const bill = (group[i] = trade(
            bills,
            date,
            desc,
            lines,
            {
              ...fields,
              due: shift(date, term),
            },
            srcTable,
            src,
          ))
          if (!rate) return
          const bank = purchase ? (i % 3 === 1 ? 1 : 0) : [0, 0, 1, 0, 3, 0, 1, 0, 2, 1, 0, 0][i]
          const paid = rnd((bill.amount * rate) / 100)
          const lag = bank > 1 ? 0 : 3 + ((m * 5 + i * 3) % 9)
          const settle = (amount, days, note) => {
            const proposed = shift(date, days)
            const entry = add(
              purchase ? 'payments' : 'receipts',
              proposed > now ? now : proposed,
              note,
              { ...fields, invoice: bill.id, bank: accounts[bank].id, amount },
            )
            pending.push([entry, bill])
          }
          if (rate === 100 && lag >= 7 && (i + m) % 3 === 0 && shift(date, lag) <= now) {
            const part = rnd(paid * 0.4)
            settle(part, 1, 'İlk taksit')
            settle(rnd(paid - part), lag, 'Kalan tutar')
          } else {
            settle(
              paid,
              lag,
              rate < 100
                ? 'Kısmi ödeme'
                : ['Banka havalesi', 'EFT', 'Nakit tahsilat', 'Kartlı tahsilat'][bank],
            )
          }
        })
      }
    }
    // Henüz faturaya dönüşmeyen teklifler ve siparişler.
    for (const purchase of [false, true]) {
      const side = purchase ? 'purchase' : 'sales'
      ;[0, 3, 5, 7].forEach((index, i) => {
        const { fields, label, lines } = bundle(purchase, index, 4)
        const desc = label + ' · ek ihtiyaç'
        const quote = trade(side + '-quotes', shift(now, i - 5), desc, lines, {
          ...fields,
          due: shift(now, 10 + i),
        })
        if (i < 2)
          trade(
            side + '-orders',
            shift(now, i - 1),
            desc,
            lines,
            { ...fields, due: shift(now, 4 + i) },
            side + '-quotes',
            quote,
          )
      })
    }
    const afterBill = (bill, lag) => {
      const date = shift(bill.date, lag)
      return date > now ? now : date
    }
    ;[
      [0, 1, 1, 2, 3, 'Açılmamış çivi paketleri'],
      [0, 2, 5, 0, 3, 'Köşesi kırık levhalar'],
      [0, 3, 2, 1, 2, 'İhtiyaç fazlası yapıştırıcı'],
      [1, 1, 4, 2, 1, 'Hasarlı membran rulosu'],
      [1, 2, 2, 1, 40, 'Nakliyede kırılan tuğlalar'],
      [1, 3, 3, 0, 2.88, 'Ton farkı olan seramikler'],
    ].forEach(([buy, m, index, pos, qty, desc]) => {
      const bill = invoices[buy][m][index]
      const ret = trade(
        buy ? 'debit-notes' : 'credit-notes',
        afterBill(bill, 2),
        desc,
        [{ ...bill.lines[pos], qty }],
        { party: bill.party, project: bill.project },
        buy ? 'purchase-invoices' : 'sales-invoices',
        bill,
      )
      pending.push([ret, bill])
    })
    for (const [m, i] of [
      [1, 1],
      [2, 3],
      [2, 9],
    ]) {
      const bill = invoices[0][m][i]
      if (bill.due < now) {
        const charge = add('late-payment-fees', shift(bill.due, 1), 'Vade farkı', {
          party: bill.party,
          amount: rnd(((bill.amount * (100 - collectionRates[m][i])) / 100) * 0.015),
        })
        pending.push([charge, bill])
      }
    }
    for (const [m, i] of [
      [1, 1],
      [2, 5],
      [3, 6],
    ]) {
      const bill = invoices[0][m][i]
      const withholding = add(
        'withholding-tax-receipts',
        afterBill(bill, 4),
        'Vergi kesintisi belgesi',
        {
          party: bill.party,
          amount: rnd(bill.net * 0.02),
        },
      )
      pending.push([withholding, bill])
    }

    for (let m = 0; m < 4; m++) {
      const qty = [24, 30, 32, 28][m]
      trade(
        'production-orders',
        at(m, 0.25),
        'Sevkiyat için palet üretimi',
        [line(3, Number((qty * 0.032).toFixed(3)), true, 0, 0), line(5, rnd(qty * 0.12), true, 0, 0)],
        { item: stock[21].id, qty, unit: stock[21].unit },
      )
      const [key, count, reason] = [
        [1, 18, 'İndirme sırasında kırılan tuğlalar'],
        [0, 2, 'Nem alan çimento torbaları'],
        [15, 1, 'Depoda hasar gören alçı levha'],
        [19, 1, 'Kesimde kullanılamayan levha'],
      ][m]
      trade('inventory-write-offs', at(m, 0.73), reason, [line(key, count, true, 0, 0)])
      trade(
        'inventory-transfers',
        at(m, 0.43),
        'Merkez depodan mağazaya raf ikmali',
        [line(22, 8 + m, true, 0, 0), line(17, 5 + m, true, 0, 0)],
        { fromLocation: 'Merkez depo', toLocation: 'Mağaza' },
      )

      const transfer = (fraction, from, to, amount, desc) =>
        add('inter-account-transfers', at(m, fraction), desc, {
          bank: accounts[from].id,
          toBank: accounts[to].id,
          amount,
        })
      transfer(0.65, 3, 0, 24000 + 1250 * m, 'POS tahsilatlarının hesaba aktarılması')
      transfer(0.91, 2, 0, 18500 + 500 * m, 'Kasa fazlasının bankaya yatırılması')
      for (const [index, hours, price, desc] of [
        [1, 3.5 + m, 680, 'Çatı metrajı ve kesim planı'],
        [2, 2 + m / 2, 550, 'Döşeme keşfi ve yerleşim çizimi'],
      ]) {
        add('billable-time', at(m, index * 0.31), desc, {
          party: parties[index].id,
          project: projects[index].id,
          qty: hours,
          price,
          amount: rnd(hours * price),
        })
      }
      add('expense-claims', at(m, 0.48), 'Şantiye ziyareti · ulaşım ve otopark', {
        employee: staff[2].id,
        amount: [640, 825.5, 715, 880][m],
      })
      add('expense-claims', at(m, 0.86), 'Depo için eldiven ve paketleme malzemesi', {
        employee: staff[1].id,
        amount: [1240, 960, 1185.5, 1030][m],
      })
      const close = at(m, 1)
      const isClosed = m < 3 || shift(now, 1).slice(0, 7) !== now.slice(0, 7)
      if (isClosed) {
        const period = close.slice(5, 7) + '/' + close.slice(0, 4)
        staff.forEach((person) =>
          add('payslips', close, period + ' ücret bordrosu', {
            employee: person.id,
            amount: person.amount,
          }),
        )
        fixed.forEach((asset, i) =>
          add('depreciation-entries', close, asset.name + ' · aylık amortisman', {
            asset: asset.id,
            amount: rnd(asset.amount / (i === 2 ? 36 : 60)),
          }),
        )
        intangible.forEach((asset) =>
          add('amortization-entries', close, asset.name + ' · aylık itfa', {
            asset: asset.id,
            amount: rnd(asset.amount / 36),
          }),
        )
      }
      // Tahakkuklar kasa veya cari hareketi oluşturmaz.
      const journal = (fraction, description, splits) =>
        add('journal-entries', at(m, fraction), description, {
          lines: splits.map(([account, balance]) => ({
            account,
            description,
            debit: Math.max(balance, 0),
            credit: Math.max(-balance, 0),
          })),
        })
      const expense = 3200 + 225 * m
      journal(0.38, 'Ofis ve mağaza gider tahakkuku', [
        ['Genel Yönetim Giderleri', expense - 850],
        ['Pazarlama ve Satış Giderleri', 850],
        ['Gider Tahakkukları', -expense],
      ])
      const income = 4800 + 400 * m
      journal(
        0.84,
        m === 0
          ? 'Atölye kesim hizmeti ve yatırım satış kârı tahakkuku'
          : 'Atölye kesim hizmeti gelir tahakkuku',
        [
          ['Gelir Tahakkukları', income],
          ['Yurt İçi Satışlar', -income * 0.75],
          [m === 0 ? 'Yatırım Satış Kârları' : 'Diğer Satış Gelirleri', -income * 0.25],
        ],
      )
      // Her ekstre bakiyesi açılıştan o günün sonuna kadar hesaplanır.
      accounts.forEach((bank, i) => {
        if (bank.type !== 'Banka') return
        const date = at(m, 0.95)
        let amount = bank.opening
        for (const [table, sign] of [
          ['receipts', 1],
          ['payments', -1],
          ['inter-account-transfers', -1],
        ]) {
          for (const tx of tables[table]) {
            if (tx.date > date) continue
            if (tx.bank === bank.id) amount += sign * tx.amount
            if (tx.toBank === bank.id) amount += tx.amount
          }
        }
        add('bank-reconciliations', date, i === 3 ? 'POS hesap özeti' : 'Banka ekstresi ile mutabakat', {
          bank: bank.id,
          amount: rnd(amount),
        })
      })
    }
    // Numaralar her belge türünde tarih sırasıyla atanır ve yıl başında yeniden başlar.
    for (const [table, prefix] of Object.entries(prefixes)) {
      let lastYear = '',
        seq = 0
      const records = tables[table]
      records.sort((a, b) => a.date.localeCompare(b.date))
      for (const record of records) {
        const y = record.date.slice(0, 4)
        if (y !== lastYear) {
          lastYear = y
          seq = table === 'sales-invoices' && record.date.slice(5, 7) !== '01' ? 100 : 0
        }
        record.ref = prefix + '-' + y + '-' + pad(++seq, 5)
      }
      records.reverse()
    }
    for (const [record, bill] of pending) record.description += ' · ' + bill.ref
    Papers.seed(tables, companyName, shift)
    CariMoves.seed(tables, now)
    Timber.seed(tables, now)
    TradePlus.seed(tables, now)
    InvPlus.seed(tables, now)
    LocalPlus.seed(tables)
    return tables
  }
})()
