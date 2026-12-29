import { expect, test, type Locator, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const mainMenu = (page: Page) => page.getByRole('navigation', { name: 'Ana menü' })
const links = (parent: Locator) =>
  parent.locator('a').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))

async function openOrder(page: Page) {
  await page.goto('/modules')
  await button(page, 'Menü sırası').click()
}

test('genel aramadan açılan Modüller sekmeler arasında aynı taslağı korur', async ({ page }) => {
  await page.goto('/')
  const search = page.getByLabel('Genel arama')
  await search.fill('Modüller')
  await page
    .getByRole('option', { name: /Modüller/ })
    .first()
    .waitFor()
  await search.press('Enter')
  const contacts = page.getByRole('checkbox', { name: 'Cariler', exact: true })
  const link = mainMenu(page).getByRole('link', { name: /Cariler/ })
  await contacts.uncheck()
  await button(page, 'Menü sırası').click()
  await expect(page).toHaveURL('/modules?tab=order')
  await expect(page.getByLabel('Cariler grubu', { exact: true })).toHaveCount(0)
  await button(page, 'Modül seçimi').click()
  await expect(contacts).not.toBeChecked()
  await expect(link).toBeVisible()
  await button(page, 'Uygula').click()
  await expect(page.locator('main h1')).toHaveText('Özet')
  await expect(link).toHaveCount(0)
})

test('grup düzenleme, atama ve sıralama Uygula ile kalıcı olur', async ({ page }) => {
  await openOrder(page)
  const menu = mainMenu(page)
  const before = await links(menu)
  const draft = page.locator('#nav-order')
  await expect(page.locator('#rail [aria-current="page"]')).toHaveText('Modüller')
  await expect(draft.locator('#order-summary-view')).toContainText('Sabit')
  await button(page, 'Grup ekle').click()
  const dialog = page.getByRole('dialog')
  const name = dialog.getByLabel('Grup adı')
  await name.fill('  ')
  await button(page, 'Ekle').click()
  await expect(dialog.getByRole('alert')).toContainText('Grup adı girin')
  await name.fill(' FİNANS ')
  await button(page, 'Ekle').click()
  await expect(dialog.getByRole('alert')).toContainText('zaten kullanılıyor')
  await name.fill('Günlük')
  for (const label of ['Cariler', 'Çek ve Senetler'])
    await dialog.getByRole('checkbox', { name: label, exact: true }).check()
  await button(page, 'Ekle').click()
  await page.getByLabel('Tahsilatlar grubu', { exact: true }).selectOption({ label: 'Günlük' })
  await button(page, 'Günlük grubu yukarı').click()
  await button(page, 'Çek ve Senetler yukarı').click()
  await button(page, 'Günlük grubunu düzenle').click()
  await name.fill('Günlük işlemler')
  await button(page, 'Kaydet').click()
  await expect(draft.getByRole('heading', { name: 'Günlük işlemler' })).toBeVisible()
  await expect(menu).not.toContainText('Günlük işlemler')
  await button(page, 'Uygula').click()
  await expect(page.locator('main h1')).toHaveText('Özet')
  await page.reload()
  const group = menu.getByRole('group', { name: 'Günlük işlemler' })
  await expect(group).toBeVisible()
  expect(await links(group)).toEqual(['/papers', '/receipts', '/cariler'])
  expect((await menu.locator('h2').allTextContents()).slice(-2)).toEqual(['Günlük işlemler', 'Yönetim'])
  const after = await links(menu)
  expect(after[0]).toBe('/')
  expect(after.sort()).toEqual(before.sort())
  await group.getByRole('link', { name: /Cariler/ }).click()
  await expect(page.locator('main h1')).toHaveText('Cariler')
  await expect(group.locator('[aria-current="page"] .count')).toHaveText('19')
})

test('grupsuz menü, gizli modül, silme ve geri alma bağlantıları korur', async ({ page }) => {
  await openOrder(page)
  const menu = mainMenu(page)
  const grouping = page.getByLabel('Menüyü gruplandır')
  await page.getByLabel('Mahsup ve Virman grubu', { exact: true }).selectOption({ label: 'Grupsuz' })
  await button(page, 'Modül seçimi').click()
  await page.getByRole('checkbox', { name: 'Cariler', exact: true }).uncheck()
  await button(page, 'Uygula').click()
  await expect(menu.getByRole('heading', { name: 'Cari hesaplar' })).toHaveCount(0)
  await expect(menu.getByRole('link', { name: /Cariler/ })).toHaveCount(0)
  await expect(menu.locator('a').nth(1)).toHaveAttribute('href', '/contact-moves')
  await page.goto('/cariler')
  await expect(menu.locator('[aria-current="page"]')).toHaveAttribute('href', '/cariler')
  await openOrder(page)
  await button(page, 'Modül seçimi').click()
  await page.getByRole('checkbox', { name: 'Cariler', exact: true }).check()
  await button(page, 'Menü sırası').click()
  await expect(page.getByLabel('Cariler grubu', { exact: true })).toHaveValue('contacts')
  await button(page, 'Finans grubunu sil').click()
  await button(page, 'Grubu sil').click()
  await button(page, 'Uygula').click()
  await expect(menu.getByRole('heading', { name: 'Finans' })).toHaveCount(0)
  await expect(menu.locator('a[href="/papers"]')).toHaveCount(1)
  await button(page, 'alitas').click()
  await button(page, 'Son işlemi geri al').click()
  await expect(menu.getByRole('heading', { name: 'Finans' })).toHaveCount(1)
  await openOrder(page)
  await grouping.uncheck()
  await button(page, 'Tahsilatlar yukarı').click()
  await button(page, 'Uygula').click()
  await expect(menu.locator('h2')).toHaveCount(0)
  await page.reload()
  await expect(menu.locator('a').nth(1)).toHaveAttribute('href', '/receipts')
  await openOrder(page)
  await expect(grouping).not.toBeChecked()
  await button(page, 'Varsayılanlara dön').click()
  await expect(grouping).toBeChecked()
  await button(page, 'Uygula').click()
  await expect(menu.getByRole('group', { name: 'Cari hesaplar' }).locator('a')).toHaveCount(2)
})

test('mobil menüde grup başlığı taşmaz ve bağlantı seçildiğinde menü kapanır', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await openOrder(page)
  await button(page, 'Finans grubunu düzenle').click()
  const title = 'GünlükFinansVeNakitHesaplarıGrubu'
  await page.getByRole('dialog').getByLabel('Grup adı').fill(title)
  await button(page, 'Kaydet').click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await button(page, 'Uygula').click()
  await button(page, 'Menü').click()
  const menu = mainMenu(page)
  await expect(menu.getByRole('heading', { name: title })).toBeVisible()
  expect(await menu.evaluate((n) => n.scrollWidth - n.clientWidth)).toBe(0)
  await menu.getByRole('link', { name: /Tahsilatlar/ }).click()
  await expect(page.locator('main h1')).toHaveText('Tahsilatlar')
  await expect(menu).toBeHidden()
  await expect(page.locator('main')).not.toHaveAttribute('inert')
})

test('Sidebar örneği ve katalog aynı başlık ve satır stillerini kullanır', async ({ page }) => {
  await page.goto('/components/Sidebar')
  await expect(page.locator('aside')).toHaveCount(1)
  const example = page.locator('.example-body .sidebar')
  await expect(example.getByRole('heading')).toHaveText(['Finans', 'Satış'])
  const styles = (root: Locator) =>
    root.evaluate((element) => {
      const title = getComputedStyle(element.querySelector('h2')!)
      const active = getComputedStyle(element.querySelector('a[aria-current="page"]')!)
      const count = getComputedStyle(element.querySelector('.count')!)
      return [
        title.fontSize,
        title.padding,
        title.color,
        active.fontSize,
        active.minHeight,
        active.boxShadow,
        count.fontSize,
        count.padding,
      ]
    })
  for (const mode of ['Klasik', 'Ferah']) {
    await page.locator('#top button.drop:not(.userbtn)').click()
    await page.locator('.popover').getByRole('button', { name: mode, exact: true }).click()
    expect(await styles(example)).toEqual(await styles(page.locator('#rail .sidebar')))
  }
  await page.getByRole('link', { name: 'Grupsuz menü' }).click()
  await expect(example.locator('h2')).toHaveCount(0)
  await expect(example.locator('[href="/sales-invoices"] .count')).toHaveText('0')
  await expect(example.locator('nav a').last()).toHaveAttribute('href', '/modules')
  expect(await page.evaluate(() => localStorage.getItem('yalcinlar-demo-2541-v1'))).toBeNull()
})

const demoLinks = [
  '/',
  '/bank-and-cash-accounts',
  '/receipts',
  '/papers',
  '/cariler',
  '/contact-moves',
  '/sales-invoices',
  '/inventory-items',
  '/journal-entries',
  '/reports',
  '/settings',
  '/modules',
]

test('12 başlıklı menüde Modüller kayar, taşınabilir ve grubu kaydedilir', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 365 })
  await page.goto('/bank-and-cash-accounts')
  const menu = mainMenu(page)
  await expect(menu.locator('a')).toHaveCount(12)
  expect(await links(menu)).toEqual(demoLinks)
  const modules = menu.getByRole('link', { name: 'Modüller' })
  await expect(modules).not.toBeInViewport()
  for (const mode of ['Ferah', 'Klasik']) {
    await page.locator('#top button.drop:not(.userbtn)').click()
    await page.locator('.popover').getByRole('button', { name: mode, exact: true }).click()
    const sizes = await menu
      .locator('a > span:first-of-type')
      .evaluateAll((labels) =>
        Array.from(
          new Set(
            labels.map((n) => getComputedStyle(n).fontSize + ' ' + n.getBoundingClientRect().height),
          ),
        ),
      )
    expect(sizes).toEqual(['12px 18'])
  }
  await menu.evaluate((n) => {
    n.scrollTop = n.scrollHeight
  })
  await expect(modules).toBeInViewport()
  await expect(menu.getByRole('link', { name: 'Özet' })).not.toBeInViewport()
  await modules.click()
  const choices = page.locator('#nav-list a')
  await expect(choices).toHaveCount(10)
  expect(await links(page.locator('#nav-list'))).toEqual(demoLinks.slice(1, -1))
  await button(page, 'Menü sırası').click()
  await page.getByLabel('Modüller grubu', { exact: true }).selectOption({ label: 'Finans' })
  await button(page, 'Modüller yukarı').click()
  await button(page, 'Uygula').click()
  await page.reload()
  const finance = menu.getByRole('group', { name: 'Finans' })
  await expect(finance.getByRole('link', { name: 'Modüller' })).toBeVisible()
  expect(await links(finance)).toEqual(['/bank-and-cash-accounts', '/receipts', '/modules', '/papers'])
  await openOrder(page)
  await button(page, 'Varsayılanlara dön').click()
  await button(page, 'Uygula').click()
  expect(await links(menu)).toEqual(demoLinks)
})

test('gizli modül doğrudan açıldığında kaydedilmiş sırada geçici olarak görünür', async ({ page }) => {
  await openOrder(page)
  const menu = mainMenu(page)
  await button(page, 'Tahsilatlar aşağı').click()
  await button(page, 'Modül seçimi').click()
  await page.getByRole('checkbox', { name: 'Tahsilatlar', exact: true }).uncheck()
  await button(page, 'Uygula').click()
  const finance = menu.getByRole('group', { name: 'Finans' })
  await expect(finance.locator('a')).toHaveCount(2)
  await page.goto('/receipts')
  await expect(finance.locator('[aria-current="page"]')).toHaveAttribute('href', '/receipts')
  expect(await links(finance)).toEqual(['/bank-and-cash-accounts', '/papers', '/receipts'])
  await finance.getByRole('link', { name: /Çek ve Senetler/ }).click()
  await expect(finance.locator('a')).toHaveCount(2)
  expect(await links(finance)).toEqual(['/bank-and-cash-accounts', '/papers'])
})

test('eski şirket ayarları ve kısayolları kaldırılan sayfaları geri getirmez', async ({ page }) => {
  const key = 'yalcinlar-demo-2541-v1'
  await page.goto('/modules')
  await expect(page.locator('main h1')).toHaveText('Modüller')
  const original = await page.evaluate((key) => {
    const db = JSON.parse(localStorage.getItem(key)!)
    const company = db.companies[0]
    company.visible = [
      'summary-view',
      'payments',
      'receipts',
      'sales-orders',
      'cariler',
      'reports',
      'settings',
      'tabs-form',
    ]
    company.menuOrder = company.visible.slice(1, -1)
    company.menuGrouping = {
      enabled: true,
      groups: [
        { id: 'custom', title: 'Benim grubum', modules: ['payments', 'receipts', 'cariler'] },
        { id: 'more', title: 'Diğer', modules: ['sales-orders', 'reports', 'settings'] },
      ],
    }
    company.tables.shortcuts = [{ id: 'old', path: 'payments', name: 'Eski ödeme kısayolu' }]
    localStorage.setItem(key, JSON.stringify(db))
    return JSON.stringify(company.tables)
  }, key)
  await page.reload()
  const menu = mainMenu(page)
  await expect(menu.getByRole('heading', { name: 'Benim grubum' })).toBeVisible()
  expect(await links(menu)).toEqual(['/', '/receipts', '/cariler', '/reports', '/settings', '/modules'])
  await expect(page.locator('.storage-warning')).toHaveCount(0)
  const search = page.getByLabel('Genel arama')
  await search.focus()
  const results = page.getByRole('listbox', { name: 'Arama sonuçları' })
  await expect(results).toBeVisible()
  expect(await links(results)).toEqual([
    '/sales-invoices/new',
    '/receipts/new',
    '/cariler/new',
    '/inventory-items/new',
    '/modules',
  ])
  for (const query of [
    'Eski ödeme kısayolu',
    'Satış Siparişleri',
    'Ödemeler',
    'Stok Sayımları',
    'Tomruk Takip',
  ]) {
    await search.fill(query)
    await expect(
      results.locator(
        'a[href^="/payments"],a[href^="/sales-orders"],a[href^="/stock-counts"],a[href^="/timber"]',
      ),
    ).toHaveCount(0)
  }
  await search.press('Escape')
  await button(page, 'Tümünü seç').click()
  await button(page, 'Uygula').click()
  await expect(page.locator('main h1')).toHaveText('Özet')
  expect((await links(menu)).sort()).toEqual([...demoLinks].sort())
  expect(
    await page.evaluate(
      (key) => JSON.stringify(JSON.parse(localStorage.getItem(key)!).companies[0].tables),
      key,
    ),
  ).toEqual(original)
})
