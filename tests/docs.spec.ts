import { test, expect, type Page } from '@playwright/test'

test('tasarım sistemi sadece kendi menüsünü ve aramasını yükler', async ({ page }) => {
  await page.goto('/components')
  const menu = page.getByRole('navigation', { name: 'Komponent dizini' })
  await expect(menu).toBeVisible()
  await expect(page.locator('aside')).toHaveCount(1)
  await expect(page.locator('aside nav')).toHaveCount(1)
  await expect(page.locator('main .library-index, #top .global-results, .rail-tools')).toHaveCount(0)
  await expect(page.getByLabel('Genel arama')).toHaveCount(0)
  await expect(page.locator('#top')).not.toContainText('YALÇINLAR')
  await expect(menu).not.toContainText('Satış Faturaları')
  await expect(menu.getByRole('link', { name: 'DataTable' })).toBeVisible()
  await menu.getByRole('link', { name: 'Card', exact: true }).click()
  await expect(page).toHaveURL('/components/Card')
  await expect(menu.locator('[aria-current="page"]')).toHaveText('Card')
  const search = page.getByLabel('Komponent ara')
  await search.fill('satış faturaları')
  await expect(page.getByText('Eşleşen komponent yok')).toBeVisible()
  await search.press('Escape')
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
  await expect(page.locator('pre')).toContainText('Son işlemler')
  await page.getByRole('link', { name: 'Önizleme' }).click()
  await expect(page).toHaveURL('/components/Card?ornek=CardTable')
  await expect(page.getByRole('cell', { name: '2.750,00 ₺' })).toBeVisible()
  await page.locator('.example-body').getByRole('link', { name: 'Tümü' }).click()
  await expect(page).toHaveURL('/#transactions')
  await expect(page.locator('#rail')).toContainText('Cariler')
  await page.goBack()
  await expect(page).toHaveURL('/components/Card?ornek=CardTable')
  await expect(page.locator('.example-body')).toBeVisible()
})

test('mobilde arama ve masaüstüne geçiş menüyü açık bırakmaz', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/components/Button')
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
    const button = style('.list-panel .filterbar .btn')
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

test('demo ve katalog üç görünümde aynı stilleri ve tercihi paylaşır', async ({ page, context }) => {
  const docs = await context.newPage()
  await page.goto('/#cariler')
  await expect(page.locator('main h1')).toHaveText('Cariler')
  await docs.goto('/components')
  await expect(docs.getByRole('table', { name: 'Örnek faturalar' })).toBeVisible()

  const menu = (tab: Page) => tab.locator('#top button.drop:not(.userbtn)')
  for (const [label, mode, source] of [
    ['Ferah', 'wide', page],
    ['Kompakt', 'compact', docs],
    ['Klasik', 'classic', page],
  ] as const) {
    await menu(source).click()
    await source.locator('.popover').getByRole('button', { name: label, exact: true }).click()
    for (const tab of [page, docs]) {
      await expect(menu(tab)).toHaveAccessibleName(label)
      await expect(tab.locator('body')).toHaveClass(mode)
    }
    for (const width of [1920, 390]) {
      for (const tab of [page, docs]) {
        await tab.setViewportSize({ width, height: 920 })
        if (mode === 'classic') {
          const sizes = await tab
            .locator('#rail nav a > span:first-of-type')
            .evaluateAll((labels) =>
              Array.from(new Set(labels.map((label) => getComputedStyle(label).fontSize))),
            )
          expect(sizes).toEqual(['12px'])
        }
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
  await page.goto('/#cariler')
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
  await page.locator('.popover').getByRole('button', { name: 'Kompakt' }).click()
  await page.reload()
  await expect(page.locator('body')).toHaveClass('compact')
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(original)
  await page.getByRole('link', { name: 'UI demosu' }).click()
  await expect(page.locator('body')).toHaveClass('compact')
})
