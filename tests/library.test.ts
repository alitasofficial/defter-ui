import { componentsUrl } from '../src/routes'
import { entryUrl } from '../src/library/navigation'
import { expect, it } from 'vitest'
import * as Components from '../src/components'
import { entries } from '../src/library/registry'

it('her ortak bileşen canlı örneği, kodu ve özellikleri ile katalogda yer alır', () => {
  const exported = Object.keys(Components).filter((name) => /^[A-Z]/.test(name))
  expect(entries.map((e) => e.name).sort()).toEqual(exported.sort())
  for (const e of entries) {
    for (const sample of e.samples) {
      expect(typeof sample.Example, e.name).toBe('function')
      expect(sample.code).toContain(e.name)
      expect(sample.code).toContain("from './components'")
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
