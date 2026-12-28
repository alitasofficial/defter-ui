import { test, expect, type Page } from '@playwright/test'

// useDisplayMode applies the body class only after hydration.
function expectHydrated(page: Page) {
  return expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
}

test('ekran düzenlerinde arama, canlı örnek, kod ve demo birbirinden bağımsızdır', async ({ page }) => {
  await page.goto('/components')
  await expectHydrated(page)
  const rail = page.getByRole('navigation', { name: 'Komponent dizini' })
  await rail.getByRole('link', { name: 'Ekran düzenleri' }).click()
  await expect(page).toHaveTitle('Ekran düzenleri · Defter UI')
  await expect(rail.locator('[aria-current=page]')).toHaveText('Ekran düzenleri')
  const main = page.getByRole('main')
  await main.getByRole('button', { name: 'Kodu gizle' }).click()
  await expect(main.getByRole('columnheader', { name: 'Kod', exact: true })).toHaveCount(0)
  const search = page.getByLabel('Komponent ara')
  await search.fill('tanım formu')
  await search.press('Enter')
  await expect(page).toHaveURL('/components/Patterns?ornek=TanimFormu')
  await expect(main.getByRole('link', { name: 'AutoGrowTextarea' })).toHaveAttribute(
    'href',
    '/components/AutoGrowTextarea',
  )
  await search.fill('finansal işlem')
  await main.getByRole('link', { name: 'Ekran düzenleri · Finansal işlem' }).click()
  await page.reload()
  await expectHydrated(page)
  await expect(main.getByLabel('Birim fiyat')).toBeVisible()
  await main.getByRole('link', { name: 'Örneğin kodu' }).click()
  await expect(page).toHaveURL('/components/InputGroup/kod?ornek=InputGroupInvoice')
  await expect(main.locator('pre')).toContainText('Satır toplamı')
  await page.goBack()
  await expect(page).toHaveURL('/components/Patterns?ornek=FinansalIslem')
  await page.setViewportSize({ width: 320, height: 800 })
  const tabs = main.getByRole('navigation', { name: 'Ekran türü' })
  for (const label of ['Liste', 'Tanım formu', 'Finansal işlem', 'Detay', 'Ayar']) {
    await tabs.getByRole('link', { name: label, exact: true }).click()
    await expect(tabs.locator('[aria-current=page]')).toHaveText(label)
    await expect(main.locator('[data-demo]')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  expect(await page.evaluate(() => localStorage.getItem('yalcinlar-demo-2541-v1'))).toBeNull()
  await main.getByRole('link', { name: 'Menü sırasını aç' }).click()
  await expect(page).toHaveURL('/modules?tab=order')
  await expect(main.getByRole('button', { name: 'Uygula' })).toBeVisible()
})

test('tasarım sistemi sadece kendi menüsünü ve aramasını yükler', async ({ page }) => {
  await page.goto('/components')
  await expectHydrated(page)
  const current = page.locator('#top .crumb [aria-current="page"]')
  await expect(current).toHaveText('Komponentler')
  const menu = page.getByRole('navigation', { name: 'Komponent dizini' })
  await expect(menu).toBeVisible()
  await expect(page.locator('aside')).toHaveCount(1)
  await expect(page.locator('aside nav')).toHaveCount(1)
  await expect(page.locator('main .library-index, #top .global-results')).toHaveCount(0)
  await expect(page.getByLabel('Genel arama')).toHaveCount(0)
  await expect(page.locator('#top')).not.toContainText('YALÇINLAR')
  await expect(menu).not.toContainText('Satış Faturaları')
  await expect(menu.getByRole('link', { name: 'DataTable' })).toBeVisible()
  await menu.getByRole('link', { name: 'Card', exact: true }).click()
  await expect(page).toHaveURL('/components/Card')
  await expect(menu.locator('[aria-current="page"]')).toHaveText('Card')
  const search = page.getByLabel('Komponent ara')
  await search.fill('satış faturaları')
  await expect(current).toHaveText('Arama sonuçları')
  await expect(page.getByText('Eşleşen komponent yok')).toBeVisible()
  await search.press('Escape')
  await expect(current).toHaveText('Card')
  await expect(page.locator('.entry-name h1')).toHaveText('Card')
  await search.fill('table')
  await search.press('Enter')
  await expect(page).toHaveURL('/components/Table')
  await expect(menu.locator('[aria-current="page"]')).toHaveText('Table')
  expect(await page.evaluate(() => localStorage.getItem('yalcinlar-demo-2541-v1'))).toBeNull()

  await page.getByRole('link', { name: 'UI demosu' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.locator('main h1')).toHaveText('Özet')
  await expect(page.locator('#rail')).toContainText('Cariler')
  await expect(page.locator('a[href*="komponentler"], a[href^="/components"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'alitas' }).click()
  await expect(page.locator('.popover:visible')).not.toContainText('Komponentler')
  await page.keyboard.press('Escape')
  await page.getByLabel('Genel arama').fill('DataTable')
  await expect(page.getByText('Sonuç bulunamadı')).toBeVisible()
})

test('eski örnek bağlantısı, sekmeler, geri ve ileri gezinme seçimi korur', async ({ page }) => {
  const props = '/components/Card/ozellikler?ornek=CardTable'
  const code = '/components/Card/kod?ornek=CardTable'
  await page.goto('/#komponentler/Card/ozellikler?ornek=CardTable')
  await expect(page).toHaveURL(props)
  await expectHydrated(page)
  await expect(page.locator('.entry-name h1')).toHaveText('Card')
  await expect(page.locator('.sample-options [aria-current]')).toHaveText('Tablolu kart')
  await expect(page.locator('.example-bar [aria-current]')).toHaveText('Özellikler')
  await expect(page.locator('main table')).toContainText('padded')
  await page.getByRole('link', { name: 'Kod', exact: true }).click()
  await expect(page).toHaveURL(code)
  await expect(page.locator('pre')).toContainText('Son işlemler')
  await page.goBack()
  await expect(page).toHaveURL(props)
  await expect(page.locator('main table')).toContainText('padded')
  await page.goForward()
  await expect(page).toHaveURL(code)
  await page.reload()
  await expectHydrated(page)
  await expect(page.locator('pre')).toContainText('Son işlemler')
  await page.getByRole('link', { name: 'Önizleme' }).click()
  await expect(page).toHaveURL('/components/Card?ornek=CardTable')
  await expect(page.getByRole('cell', { name: '2.750,00 ₺' })).toBeVisible()
  await page.locator('.example-body').getByRole('link', { name: 'Tümü' }).click()
  await expect(page).toHaveURL('/transactions')
  await expect(page.locator('#rail')).toContainText('Cariler')
  await page.goBack()
  await expect(page).toHaveURL('/components/Card?ornek=CardTable')
  await expect(page.locator('.example-body')).toBeVisible()
  await expect(page.locator('body')).not.toHaveAttribute('data-print')
})

test('mobilde arama ve masaüstüne geçiş menüyü açık bırakmaz', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/components/Button')
  await expectHydrated(page)
  const toggle = page.getByRole('button', { name: 'Menü', exact: true })
  const main = page.locator('main')
  await toggle.click()
  await expect(page.locator('aside')).toBeVisible()
  await page.keyboard.press('Control+k')
  await expect(page.getByLabel('Komponent ara')).toBeFocused()
  await expect(page.locator('aside')).toBeHidden()
  await page.keyboard.type('card')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/components/Card')
  await expect(main).not.toHaveAttribute('inert')
  await toggle.click()
  await page.setViewportSize({ width: 1120, height: 850 })
  await expect(page.locator('aside')).toHaveCount(1)
  await expect(main).not.toHaveAttribute('inert')
  await page.locator('aside').getByRole('link', { name: 'Button', exact: true }).click()
  await expect(page).toHaveURL('/components/Button')
  await page.setViewportSize({ width: 390, height: 800 })
  await expect(page.locator('aside')).toBeHidden()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

function appearance(page: Page) {
  return page.evaluate(() => {
    const style = (selector: string) => getComputedStyle(document.querySelector(selector)!)
    const top = style('#top')
    const menu = style('#rail a[aria-current="page"]')
    const group = style('#rail .sidebar h2')
    const count = style('#rail .sidebar .count')
    const search = style('#top .header-search')
    const title = document.querySelector('main h1')!
    const panel = style('.list-panel > .panel-head')
    const button = style('.list-panel .panel-head .btn')
    const input = style('.list-panel .searchbox input')
    const cell = style('.list-panel tbody td:nth-child(2)')
    return {
      header: [top.height, top.background, top.borderBottom],
      search: [search.width, search.height, search.border, search.borderRadius],
      sidebar: [style('#rail').width, menu.fontSize, menu.padding, menu.color, menu.boxShadow],
      group: [group.color, group.fontSize, group.fontWeight, group.padding, group.borderBottom],
      count: [count.fontSize, count.padding, count.color, count.border],
      content: [
        style('#main').padding,
        getComputedStyle(title).fontSize,
        title.getBoundingClientRect().x,
      ],
      button: [button.background, button.padding, button.borderRadius, button.fontSize],
      input: [input.height, input.fontSize, input.padding, input.border],
      panel: [panel.padding, panel.backgroundColor, panel.fontSize],
      cell: [cell.fontSize, cell.padding, cell.borderBottom],
    }
  })
}

test('demo ve katalog iki görünümde aynı stilleri, ölçüleri ve tercihi paylaşır', async ({
  page,
  context,
}) => {
  const docs = await context.newPage()
  await page.goto('/cariler')
  await expectHydrated(page)
  await expect(page.locator('main h1')).toHaveText('Cariler')
  await docs.goto('/components')
  await expectHydrated(docs)
  await expect(docs.getByRole('table', { name: 'Örnek faturalar' })).toBeVisible()

  const menu = (tab: Page) => tab.locator('#top button.drop:not(.userbtn)')
  for (const [label, mode, source] of [
    ['Ferah', 'wide', page],
    ['Klasik', 'classic', docs],
  ] as const) {
    await menu(source).click()
    await expect(source.locator('.popover:visible').getByRole('button')).toHaveText(['Klasik', 'Ferah'])
    await source.locator('.popover').getByRole('button', { name: label, exact: true }).click()
    for (const tab of [page, docs]) {
      await expect(menu(tab)).toHaveAccessibleName(label)
      await expect(tab.locator('body')).toHaveClass(mode)
    }
    for (const width of [2560, 1920, 1366, 821, 820, 390]) {
      for (const tab of [page, docs]) {
        await tab.setViewportSize({ width, height: 920 })
        const sizes = await tab
          .locator('#rail nav a > span:first-of-type')
          .evaluateAll((labels) =>
            Array.from(new Set(labels.map((label) => getComputedStyle(label).fontSize))),
          )
        expect(sizes).toEqual(['12px'])
        const bounds = await tab.locator('#main').evaluate((main) => {
          const side = document.querySelector('#rail')!.getBoundingClientRect().width
          const content = main.getBoundingClientRect()
          return {
            width: content.width,
            available: document.documentElement.clientWidth - side,
            left: content.left - side,
          }
        })
        expect(bounds.width).toBe(Math.min(1440, bounds.available))
        expect(bounds.left).toBeCloseTo((bounds.available - bounds.width) / 2)
        expect(await tab.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      }
      expect(await appearance(docs), label + ' · ' + width).toEqual(await appearance(page))
    }
  }

  await docs.setViewportSize({ width: 1280, height: 800 })
  await docs.getByRole('navigation', { name: 'Komponent dizini' }).getByText('DataTable').click()
  await docs.getByRole('button', { name: 'Dar', exact: true }).click()
  const textCell = '.list-panel td.list-text'
  const minWidth = await page
    .locator(textCell)
    .first()
    .evaluate((td) => getComputedStyle(td).minWidth)
  await expect(docs.locator(textCell).first()).toHaveCSS('min-width', minWidth)
})

test('eski demo tercihi korunur, katalog sadece görünümü kaydeder', async ({ page }) => {
  const key = 'yalcinlar-demo-2541-v1'
  await page.goto('/cariler')
  await page.waitForFunction((key) => !!localStorage.getItem(key), key)
  await page.evaluate((key) => {
    const database = JSON.parse(localStorage.getItem(key)!)
    localStorage.setItem(key, JSON.stringify({ ...database, mode: 'wide' }))
  }, key)
  await page.reload()
  await expect(page.locator('body')).toHaveClass('wide')
  const original = await page.evaluate((key) => localStorage.getItem(key), key)
  await page.goto('/components/DataTable')
  await expect(page.locator('body')).toHaveClass('wide')
  await page.locator('#top').getByRole('button', { name: 'Ferah' }).click()
  await page.locator('.popover').getByRole('button', { name: 'Klasik' }).click()
  await page.reload()
  await expect(page.locator('body')).toHaveClass('classic')
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(original)
  await page.getByRole('link', { name: 'UI demosu' }).click()
  await expect(page.locator('body')).toHaveClass('classic')
})

test('kaldırılan görünümden Klasik görünüme geçiş ortak tercihi günceller', async ({ page }) => {
  await page.goto('/components')
  await expectHydrated(page)
  await page.evaluate(() => localStorage.setItem('defter-ui-mode', 'compact'))
  await page.reload()
  await expect(page.locator('body')).toHaveClass('classic')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('defter-ui-mode'))).toBe('classic')
  await page.goto('/settings/themes')
  await expect(page.locator('main')).toContainText('Klasik')
  await expect(page.locator('main')).toContainText('Ferah')
  await expect(page.locator('body')).not.toContainText('Kompakt')
  await page.evaluate(() => {
    const key = 'yalcinlar-demo-2541-v1'
    const db = JSON.parse(localStorage.getItem(key)!)
    db.mode = 'compact'
    localStorage.setItem(key, JSON.stringify(db))
    localStorage.removeItem('defter-ui-mode')
  })
  await page.reload()
  await expect(page.locator('body')).toHaveClass('classic')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('defter-ui-mode'))).toBe('classic')
})
