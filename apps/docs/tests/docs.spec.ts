import { expect, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import * as ui from '@defter/ui'
import * as shell from '@defter/ui/shell'

test('yayımlanan her React bileşeninin kodu ve çalışır örneği var', async ({ page }) => {
  test.setTimeout(90000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url())
  })
  await page.goto('/')
  const controls = Object.entries({ ...ui, ...shell })
    .filter(([key, value]) => /^[A-Z]/.test(key) && typeof value === 'function')
    .map(([key]) => key)
    .sort()
  const links = page.locator('aside .ref-nav-section a')
  await expect(links).toHaveCount(controls.length)
  expect((await links.allTextContents()).sort()).toEqual(controls)
  for (const name of controls) {
    await page.goto('/#/' + name)
    await expect(page.locator('.ref-intro h1')).toHaveText(name)
    await expect(page.locator('.ref-stage')).toBeAttached()
    await expect(page.locator('#ornek-kod pre')).toContainText('@defter/ui')
    await expect(page.locator('.ref-tips')).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('arama, örnek sıfırlama, kaynak kopyalama ve yoğunluk', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.keyboard.press('Control+k')
  const field = page.getByRole('combobox', { name: 'Arama' })
  await expect(field).toBeFocused()
  await field.fill('MoneyInput')
  await field.press('Enter')
  await expect(page.locator('.ref-intro h1')).toHaveText('MoneyInput')
  const amount = page.locator('.ref-stage input').first()
  await amount.fill('1.234,50')
  await page.getByLabel('Yoğunluk').selectOption('wide')
  await expect(page.locator('.ref-stage')).toHaveAttribute('data-defter-density', 'wide')
  await expect(amount).toHaveValue('1.234,50')
  await page.getByRole('button', { name: 'Sıfırla' }).click()
  await expect(amount).not.toHaveValue('1.234,50')
  await page.locator('.ref-code button').click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('MoneyInput')
  await page.getByText('Kodu gizle').click()
  await expect(page.locator('#ornek-kod')).not.toBeVisible()
})
test('mobil kılavuz klavye ile açılır ve örnek sayfa dışına taşmaz', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menüyü aç' })
  await menu.focus()
  await menu.press('Enter')
  await page.getByRole('dialog').getByText('DataTable', { exact: true }).click()
  await expect(page.locator('.ref-intro h1')).toHaveText('DataTable')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})
test('temel sayfalarda erişilebilir adlar ve kontrast', async ({ page }) => {
  test.setTimeout(90000)
  for (const name of [
    'baslangic',
    'kurulum',
    'api',
    'DataTable',
    'EditableRows',
    'MoneyInput',
    'MultiSelect',
    'RadioGroup',
    'Switch',
    'Tooltip',
    'Popover',
    'PeriodPicker',
  ]) {
    await page.goto('/#/' + name)
    await expect(page.locator('aside a[aria-current]')).toHaveAttribute('href', '#/' + name)
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(scan.violations.map((v) => [name, v.id, v.nodes.map((n) => n.target)])).toEqual([])
  }
})
