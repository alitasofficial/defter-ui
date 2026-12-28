import { expect, test } from '@playwright/test'

test('sunucu sağlık kontrolünü, katalog içeriğini ve isteğe özgü güvenlik başlıklarını sunar', async ({
  request,
}) => {
  const health = await request.get('/healthz')
  expect(health.status()).toBe(200)
  expect((await health.text()).trim()).toBe('ok')
  const first = await request.get('/components/Sidebar')
  expect(first.status()).toBe(200)
  const html = await first.text()
  expect(html).toContain('<h1>Sidebar</h1>')
  expect(html).toContain('Örnek yan menü')
  expect(html).not.toContain('YALÇINLAR')
  const headers = first.headers()
  expect(headers['x-robots-tag']).toContain('noindex')
  expect(headers['x-content-type-options']).toBe('nosniff')
  const nonce = headers['content-security-policy'].match(/'nonce-([^']+)'/)?.[1]
  expect(nonce).toBeTruthy()
  expect(html).toContain('nonce="' + nonce + '"')
  const second = await request.get('/components/Sidebar')
  expect(second.headers()['content-security-policy']).not.toContain('nonce-' + nonce)
  const local = await request.get('/cariler/view/cr001')
  expect(local.status()).toBe(200)
  expect(await local.text()).not.toContain('Gökavlu')
})

test('hem eski adres hem yer imi Modüller sayfasını açar', async ({ page, request }) => {
  const redirect = await request.get('/tabs-form?tab=order', { maxRedirects: 0 })
  expect([301, 302, 307, 308]).toContain(redirect.status())
  expect(redirect.headers().location).toBe('/modules?tab=order')
  for (const address of ['/tabs-form', '/#tabs-form', '/#/tabs-form', '/modules']) {
    await page.goto(address)
    await expect(page.locator('main h1')).toHaveText('Modüller')
    await expect(page).toHaveURL('/modules')
    await expect(page.locator('#rail [aria-current]')).toHaveAttribute('href', '/modules')
  }
  await page.getByRole('button', { name: 'Menü sırası' }).click()
  await expect(page).toHaveURL('/modules?tab=order')
  await page.reload()
  await expect(page.locator('#nav-order')).toBeVisible()
  await page.getByRole('button', { name: 'Modül seçimi' }).click()
  await expect(page).toHaveURL('/modules')
  await page.goto('/#tabs-form?tab=order')
  await expect(page.locator('#nav-order')).toBeVisible()
  await expect(page).toHaveURL('/modules?tab=order')
})

test('eski cari kartı sorguyu korur, menü ve geçmiş belgeyi yeniden yüklemez', async ({ page }) => {
  await page.goto('/#cariler/view/cr001?tab=details')
  await expect(page).toHaveURL('/cariler/view/cr001?tab=details')
  await expect(page.getByRole('button', { name: 'Cari Detayları' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const documents: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'document') documents.push(request.url())
  })
  await page.locator('#rail a[href="/modules"]').click()
  await expect(page.locator('main h1')).toHaveText('Modüller')
  await page.goBack()
  await expect(page).toHaveURL('/cariler/view/cr001?tab=details')
  await expect(page.getByRole('button', { name: 'Cari Detayları' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.goForward()
  await expect(page.locator('main h1')).toHaveText('Modüller')
  expect(documents).toEqual([])
})

test('katalog yer imi şirket açmadan sekme, örnek ve kod içeriğini korur', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/#komponentler/Card/kod?ornek=CardTable')
  await expect(page).toHaveURL('/components/Card/kod?ornek=CardTable')
  await expect(page.locator('pre')).toContainText("from '@defter/ui'")
  await page.goto('/#koponentler/Foundations')
  await expect(page).toHaveURL('/components/Foundations')
  await expect(page.locator('.fd-type .number').first()).toHaveText('18 / 24 · 700')
  expect(errors).toEqual([])
  expect(await page.evaluate(() => localStorage.getItem('yalcinlar-demo-2541-v1'))).toBeNull()
})
