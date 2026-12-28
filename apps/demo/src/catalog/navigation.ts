import { componentsRoot } from '../urls'
import { norm } from '@defter/ui/utils'

export const guides = [
  {
    name: 'Foundations',
    label: 'Temeller',
    icon: 'ruler',
    keywords: 'tasarım değerleri boyut tipografi renk boşluk kenar gölge simge',
  },
  {
    name: 'Patterns',
    label: 'Ekran düzenleri',
    icon: 'panels-top-left',
    keywords: 'yerleşim ekran kalıpları',
  },
] as const

export const findGuide = (name: string) => guides.find((guide) => norm(guide.name) === norm(name))

export function entryUrl(name: string, tab = '', example = '') {
  return componentsRoot + '/' + name + (tab ? '/' + tab : '') + (example ? '?ornek=' + example : '')
}

export const catalogRoute = {
  validateSearch: (search: Record<string, unknown>): { ornek?: string } =>
    typeof search.ornek === 'string' ? { ornek: search.ornek } : {},
  head: ({ params }: { params: { component: string } }) => ({
    meta: [{ title: (findGuide(params.component)?.label ?? params.component) + ' · Defter UI' }],
  }),
}
