import type { ComponentType } from 'react'
import info from 'virtual:defter-api'
import { guide as core } from './examples/core/guide'
import { guide as additions } from './examples/new/guide'

interface Notes {
  category: string
  summary: string
  keyboard: string
  note: string
}
const guides: Record<string, Notes> = { ...core, ...additions }
const modules = import.meta.glob<{ default: ComponentType }>('./examples/*/*.tsx', { eager: true })
const code = import.meta.glob<string>('./examples/*/*.tsx', {
  eager: true,
  query: '?raw',
  import: 'default',
})
export const library = Object.entries(modules)
  .map(([path, module]) => {
    const name = path.split('/').at(-1)!.slice(0, -4)
    const api = info.api[name]
    if (!api || !guides[name]) throw new Error('Eksik belge: ' + name)
    return { name, ...guides[name], api, Example: module.default, code: code[path].trim() }
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))
export type Entry = (typeof library)[number]
export const groups = [
  'Temeller',
  'Formlar',
  'Finans',
  'Tarihler',
  'Veri',
  'Katmanlar',
  'Gezinme',
  'Geri bildirim',
  'Yerleşim',
]
export const repo = 'https://github.com/alitasofficial/defter-ui'
export const version = info.version
export const pageNames: Record<string, string> = {
  baslangic: 'Genel bakış',
  kurulum: 'Kurulum',
  tasarim: 'Tema ve yoğunluk',
  bilesenler: 'Bileşenler',
  tarifler: 'Uygulama örnekleri',
  api: 'API dizini',
  surum: 'Sürüm ve geçiş',
}
export const href = (name: string) => '#/' + name
export const byName = (name: string) => library.find((item) => item.name === name)
