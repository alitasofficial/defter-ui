import { expect, test } from '@playwright/test'

test('Temeller sayfası gerçek tema ölçeğini gösterir, değişkeni kopyalar ve örnekleri sıfırlar', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/components/Button')
  await expect(page.locator('body')).toHaveClass(/classic|wide/)
  const rail = page.getByRole('navigation', { name: 'Komponent dizini' })
  await rail.getByRole('link', { name: 'Temeller' }).click()
  await expect(page).toHaveURL('/components/Foundations')
  await expect(rail.locator('[aria-current=page]')).toHaveText('Temeller')
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { name: 'Temeller' })).toBeVisible()
  await expect(main.locator('.fd-type .number')).toHaveText([
    '18 / 24 · 700',
    '16 / 22 · 600',
    '14 / 20 · 600',
    '12 / 18 · 400',
    '11 / 16 · 500',
  ])
  await main.getByRole('button', { name: '--color-primary' }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('var(--color-primary)')
  const state = main.getByLabel('Durum', { exact: true })
  const field = main.getByRole('textbox', { name: 'Referans' })
  await field.fill('2027')
  await state.selectOption('invalid')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(field).toHaveAccessibleDescription('Bu referans zaten kullanılıyor.')
  await state.selectOption('readOnly')
  await expect(field).toBeEnabled()
  await expect(field).not.toBeEditable()
  await state.selectOption('disabled')
  await expect(field).toBeDisabled()
  await main.getByRole('button', { name: 'Örnekleri sıfırla' }).click()
  await expect(field).toBeEditable()
  await expect(field).toHaveValue('SF-2027-001')
  await main.getByRole('link', { name: 'Örnek', exact: true }).click()
  await expect(page).toHaveURL('/components/Input?ornek=InputSizes')
  const search = page.getByLabel('Komponent ara')
  await search.fill('tipografi')
  await search.press('Enter')
  await expect(page).toHaveURL('/components/Foundations')
})

test('Temeller dar ve geniş görünümde kontrol ve simge boyutlarını korur', async ({ page }) => {
  await page.goto('/components/Foundations')
  await expect(page.locator('body')).toHaveClass(/classic|wide/)
  for (const width of [1440, 920, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const samples = await page.locator('.fd-size').evaluateAll((rows) =>
      rows.map((row) => {
        const [input, select, button] = Array.from(row.querySelectorAll('input, select, button'), (e) =>
          e.getBoundingClientRect(),
        )
        return [
          input.height,
          select.height,
          button.height,
          input.right <= select.left && select.right <= button.left,
        ]
      }),
    )
    expect(samples).toEqual([24, 27, 36].map((size) => [size, size, size, true]))
    const icons = await page
      .locator('.fd-icon .actions > svg:first-child')
      .evaluateAll((items) =>
        items.map((el) => [el.getBoundingClientRect().width, getComputedStyle(el).strokeWidth]),
      )
    expect(icons).toEqual([14, 16, 20].map((size) => [size, '1.7px']))
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('kısmi tema ana uygulamaya sızmaz; portal kök dışındayken de biçimlenir', async ({ page }) => {
  await page.goto('/components/Dropdown')
  await expect(page.locator('body')).toHaveClass(/classic|wide/)
  // Simulate an application embedding Defter UI in just one subtree with the same CSS bundle.
  await page.evaluate(() => {
    document.documentElement.removeAttribute('data-defter-ui')
    document.getElementById('root')!.setAttribute('data-defter-ui', '')
    const host = document.createElement('div')
    host.id = 'host'
    host.innerHTML = '<button class="btn">Bağımsız</button><input/><a href="/">Bağlantı</a>'
    document.body.prepend(host)
  })
  await expect(page.locator('#root')).toHaveCSS('padding-left', '0px')
  await expect(page.locator('#host button')).not.toHaveCSS('font-family', /Inter/)
  await expect(page.locator('#host input')).toHaveCSS('min-height', '0px')
  await expect(page.locator('#host a')).toHaveCSS('text-decoration-line', 'underline')
  const trigger = page.getByRole('button', { name: 'Tüm faturalar', exact: true })
  await expect(trigger).toHaveCSS('height', '27px')
  await expect(trigger).toHaveCSS('font-family', /^Inter/)
  await trigger.click()
  const menu = page.locator('body > [data-defter-ui="portal"] .popover')
  await expect(menu).toHaveCSS('font-family', /^Inter/)
  await expect(menu).toHaveCSS('font-size', '12px')
  await menu.getByRole('button', { name: 'Açık faturalar' }).click()
  await expect(page.getByRole('main').getByRole('button', { name: 'Açık faturalar' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  const toggle = page.getByRole('button', { name: 'Menü', exact: true })
  await toggle.click()
  await expect(page.locator('#rail')).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Escape')
  await expect(page.locator('#rail')).toBeHidden()
  await expect(toggle).toBeFocused()
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
})
