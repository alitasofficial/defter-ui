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
