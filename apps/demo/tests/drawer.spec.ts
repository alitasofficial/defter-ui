import { expect, test, type Page } from '@playwright/test'

async function openExample(page: Page, variant = '') {
  await page.goto('/components/Drawer' + variant)
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  const trigger = page.getByRole('button', { name: variant ? 'Paneli aç' : 'Filtreleri aç' })
  await trigger.click()
  const drawer = page.getByRole('dialog', { name: variant ? 'Bilgi' : 'Fatura filtreleri' })
  await expect(drawer).toBeInViewport({ ratio: 1 })
  return { trigger, drawer }
}

test('sağ panel Esc, kapat düğmesi ve dışarı tıklamayla kapanıp odağı geri verir', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const { trigger, drawer } = await openExample(page)
  const box = (await drawer.boundingBox())!
  expect(box.x).toBeGreaterThan(0)
  expect(box.x + box.width).toBeCloseTo(1280)
  expect(box.height).toBe(800)
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await drawer.getByRole('button', { name: 'Kapat', exact: true }).click()
  await expect(drawer).toBeHidden()
  await trigger.click()
  await expect(drawer).toBeInViewport({ ratio: 1 })
  await page.mouse.click(10, 100)
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
})

test('sol panel ekran daralınca alta geçer ve başlık ile alt eylemler sabit kalır', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 821, height: 600 })
  const { drawer } = await openExample(page, '?ornek=DrawerLeft')
  const box = (await drawer.boundingBox())!
  expect(box.x).toBe(0)
  expect(box.width).toBeLessThan(821)
  expect(box.height).toBe(600)
  await page.setViewportSize({ width: 820, height: 600 })
  await expect(drawer.locator('.ui-drawer-handle')).toBeVisible()
  await expect(drawer).toHaveCSS('width', '820px')
  await page.setViewportSize({ width: 320, height: 176 })
  const body = drawer.locator('.ui-drawer-body')
  await body.hover()
  await page.mouse.wheel(0, 400)
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await expect(drawer.locator('.ui-drawer-head')).toBeInViewport({ ratio: 1 })
  await expect(drawer.locator('.ui-drawer-foot')).toBeInViewport({ ratio: 1 })
})

test('dar önizlemede katalog boyutları korunur ve yalnızca uygulanan filtreler kalır', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/components/Drawer')
  await expect(page.locator('body')).toHaveClass(/\b(classic|wide)\b/)
  await page.getByRole('button', { name: 'Dar', exact: true }).click()
  const sample = page.locator('[data-demo="Drawer"]')
  const trigger = sample.getByRole('button', { name: 'Filtreleri aç' })
  await trigger.click()
  const drawer = page.getByRole('dialog', { name: 'Fatura filtreleri' })
  await expect(drawer.locator('.ui-drawer-handle')).toBeVisible()
  for (const control of await drawer.locator('button, select').all()) {
    await expect(control).toHaveCSS('height', '27px')
  }
  await drawer.getByLabel('Fatura türü').selectOption('Satış')
  await drawer.getByRole('button', { name: 'Uygula' }).click()
  await expect(sample.locator('output')).toHaveText('Satış · Tüm durumlar')
  await trigger.click()
  await drawer.getByLabel('Ödeme durumu').selectOption('Açık')
  await drawer.getByRole('button', { name: 'Vazgeç' }).click()
  await expect(drawer).toBeHidden()
  await expect(sample.locator('output')).toHaveText('Satış · Tüm durumlar')
})

test('mobilde panel parmağı izler, kısa çekişte yerine döner, aşağı sürüklenince kapanır', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Dokunma hareketleri için Chromium CDP gerekir.')
  await page.setViewportSize({ width: 390, height: 800 })
  const { drawer } = await openExample(page)
  const box = (await drawer.boundingBox())!
  expect(box.width).toBe(390)
  expect(box.y).toBeGreaterThan(0)
  expect(box.y + box.height).toBeCloseTo(800)

  const handle = (await drawer.locator('.ui-drawer-handle').boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dy = 0) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : [{ x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 + dy }],
    })
  await touch('touchStart')
  await touch('touchMove', 40)
  await expect.poll(async () => (await drawer.boundingBox())!.y).toBeGreaterThan(box.y + 10)
  await touch('touchMove', 5)
  await touch('touchEnd')
  await expect(drawer).toBeInViewport({ ratio: 1 })
  await touch('touchStart')
  await touch('touchMove', box.height * 0.6)
  await touch('touchEnd')
  await expect(drawer).toBeHidden()
  await cdp.detach()
})
