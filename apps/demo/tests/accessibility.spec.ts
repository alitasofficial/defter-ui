import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('temel ekranlarda erişilebilirlik', async ({ page }) => {
  test.setTimeout(180000)
  const issues: string[] = []
  for (const path of [
    '/',
    '/components',
    '/components/Foundations',
    '/components/Patterns',
    '/components/Sidebar',
    '/components/Button/kod',
    '/components/Card/ozellikler?ornek=CardTable',
    'sales-invoices',
    'sales-invoices/new',
    'cariler/view/cr001',
    'reports',
    'settings',
    'papers',
    'modules',
  ]) {
    await page.goto('about:blank')
    await page.goto(path.startsWith('/') ? path : '/' + path)
    await page.locator('main h1').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    for (const v of violations)
      issues.push(
        [
          path,
          v.id,
          v.nodes.length,
          v.nodes.slice(0, 2).map((n) => n.target + ' ' + n.failureSummary?.slice(0, 130)),
        ].join(' · '),
      )
  }
  expect(issues).toEqual([])
})
