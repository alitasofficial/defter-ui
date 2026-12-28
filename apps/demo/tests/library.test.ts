import { componentsUrl } from '../src/urls'
import { entryUrl } from '../src/catalog/navigation'
import { expect, it } from 'vitest'
import * as Components from '@defter/ui'
import { entries } from '../src/catalog/registry'
import { patterns } from '../src/catalog/patterns'

it('ekran düzenleri yalnızca kayıtlı bileşenleri ve çalışan örneklerini kullanır', () => {
  expect(new Set(patterns.map((p) => p.key)).size).toBe(patterns.length)
  for (const { steps, preview } of patterns) {
    for (const [, , parts] of steps) {
      for (const name of parts)
        expect(
          entries.some((e) => e.name === name),
          name,
        ).toBe(true)
    }
    const entry = entries.find((e) => e.name === preview.component)
    expect(entry?.samples.map((s) => s.key)).toContain(preview.example ?? '')
  }
})

it('her ortak bileşen canlı örneği, kodu ve özellikleri ile katalogda yer alır', () => {
  const exported = Object.keys(Components).filter((name) => /^[A-Z]/.test(name))
  expect(entries.map((e) => e.name).sort()).toEqual(exported.sort())
  for (const e of entries) {
    for (const sample of e.samples) {
      expect(typeof sample.Example, e.name).toBe('function')
      expect(sample.code).toContain(e.name)
      expect(sample.code).toContain("from '@defter/ui'")
    }
    expect(e.props.length).toBeGreaterThan(0)
  }
})

it('eski dokümantasyon adreslerinde örnekler ve sekmeler korunur', () => {
  const canonical = entryUrl('Card', 'ozellikler', 'CardTable')
  expect(canonical).toBe('/components/Card/ozellikler?ornek=CardTable')
  for (const old of ['#komponentler', '#/components', '/koponentler', '/komponentler', '/components']) {
    expect(componentsUrl(old + '/Card/ozellikler?ornek=CardTable')).toBe(canonical)
    expect(componentsUrl(old + '/')).toBe('/components')
  }
  for (const other of ['/', 'cariler', '#summary-view', '/components-test', '/settings/components'])
    expect(componentsUrl(other)).toBeNull()
})
