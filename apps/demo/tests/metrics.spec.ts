import { expect, test, type Locator } from '@playwright/test'

const viewports = [
  { width: 1366, height: 900 },
  { width: 390, height: 844 },
]

async function checkControls(controls: Locator, heights: number | number[]) {
  await expect(controls.first()).toBeVisible()
  const actual = await controls.evaluateAll((nodes) =>
    nodes.map((node) => {
      const { fontFamily, fontSize, lineHeight } = getComputedStyle(node)
      return [node.getBoundingClientRect().height, fontFamily.split(',')[0], fontSize, lineHeight]
    }),
  )
  const expected = Array.isArray(heights) ? heights : actual.map(() => heights)
  expect(actual, controls.toString()).toEqual(expected.map((h) => [h, 'Inter', '12px', '18px']))
}

for (const mode of ['classic', 'wide']) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((mode) => localStorage.setItem('defter-ui-mode', mode), mode)
    })

    test('katalog ve fatura listesinde kontrol boyları ekran genişliğinden bağımsızdır', async ({
      page,
    }) => {
      await page.goto('/components/Input?ornek=InputSizes')
      await expect(page.locator('body')).toHaveClass(mode)
      const example = page.locator('[data-demo="Input"]')
      for (const viewport of viewports) {
        await page.setViewportSize(viewport)
        for (const selector of ['input', 'select', 'button'])
          await checkControls(example.locator(selector), [24, 27, 36])
      }

      await page.goto('/sales-invoices')
      await expect(page.locator('body')).toHaveClass(mode)
      const main = page.getByRole('main')
      const filter = main.getByRole('button', { name: 'Filtrele', exact: true })
      const date = main.getByRole('button', { name: 'Fatura tarihi', exact: true })
      await filter.click()
      const advanced = main.locator('.advanced-filters')
      for (const viewport of viewports) {
        await page.setViewportSize(viewport)
        await checkControls(main.getByRole('link', { name: 'Yeni Satış Faturası' }), 27)
        await checkControls(filter, 24)
        await checkControls(date, 24)
        await checkControls(main.getByRole('combobox', { name: 'Sayfa başına kayıt' }), 24)
        await checkControls(main.getByRole('searchbox', { name: 'Listede ara' }), 24)
        for (const selector of ['select', 'button']) await checkControls(advanced.locator(selector), 24)
      }
      await date.click()
      await page.getByRole('button', { name: /^Özel aralık/ }).click()
      const range = page.getByRole('dialog').locator('input[type=date]')
      for (const viewport of viewports) {
        await page.setViewportSize(viewport)
        await checkControls(range, [24, 24])
      }
    })

    test('yardımcı metin, etiket, kart, tutar ve sayfa başlığı yazı ölçeğini korur', async ({
      page,
    }) => {
      await page.goto('/components')
      await expect(page.locator('body')).toHaveClass(mode)
      for (const viewport of viewports) {
        await page.setViewportSize(viewport)
        for (const [selector, size, line] of [
          ['[data-demo="Field"] .field-hint', 11, 16],
          ['[data-demo="Badge"] .badge', 11, 16],
          ['[data-demo="Table"] th', 11, 16],
          ['[data-demo="Field"] label', 12, 18],
          ['[data-demo="Card"] .panel-head', 14, 20],
          ['[data-demo="StatCard"] .stat strong', 16, 22],
          ['main h1', 18, 24],
        ] as const) {
          const text = page.locator(selector).first()
          await expect(text).toHaveCSS('font-family', /^Inter\b/)
          await expect(text).toHaveCSS('font-size', size + 'px')
          await expect(text).toHaveCSS('line-height', line + 'px')
        }
      }
    })
  })
}

test('belge satırının simge düğmeleri alanlarla aynı boyda ve karedir', async ({ page }) => {
  await page.goto('/sales-invoices/new')
  const editor = page.locator('.document-editor')
  const icons = editor.locator('.input-row > .btn, .line-actions > .btn')
  await expect(icons).toHaveCount(4)
  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await checkControls(editor.getByRole('combobox', { name: 'Cari (Müşteri)' }), 27)
    await checkControls(editor.locator('.editor-row :is(input, select, textarea)'), 27)
    await checkControls(icons, 27)
    for (const icon of await icons.all()) await expect(icon).toHaveCSS('width', '27px')
    await expect(editor.locator('.editor-subtotal strong')).toHaveCSS('font-weight', '700')
  }
})

test('Türkçe noktasız ı her ağırlıkta yerel Inter dosyasından çizilir', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Gerçek glif kaynağı için Chromium CDP gerekir.')
  await page.goto('/components/Input')
  await expect(page.locator('[data-demo="Input"]')).toBeVisible()
  const weights = [400, 500, 600, 700]
  // Computed font-family alone cannot detect a fallback for one missing glyph.
  await page.evaluate(async (weights) => {
    for (const weight of weights) {
      const probe = document.createElement('span')
      probe.id = 'inter-' + weight
      probe.style.fontWeight = String(weight)
      probe.textContent = 'ı'
      document.body.append(probe)
    }
    await Promise.all(weights.map((weight) => document.fonts.load(weight + ' 12px Inter', 'ı')))
    await document.fonts.ready
  }, weights)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  const { root } = await cdp.send('DOM.getDocument')
  for (const weight of weights) {
    const { nodeId } = await cdp.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: '#inter-' + weight,
    })
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
    expect(fonts, 'Inter ' + weight).toMatchObject([
      { familyName: expect.stringMatching(/^Inter\b/), isCustomFont: true, glyphCount: 1 },
    ])
  }
  await cdp.detach()
})
