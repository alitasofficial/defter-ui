import { componentsRoot } from '../urls'

export function entryUrl(name: string, tab = '', example = '') {
  return componentsRoot + '/' + name + (tab ? '/' + tab : '') + (example ? '?ornek=' + example : '')
}

export const catalogRoute = {
  validateSearch: (search: Record<string, unknown>): { ornek?: string } =>
    typeof search.ornek === 'string' ? { ornek: search.ornek } : {},
  head: ({ params }: { params: { component: string } }) => ({
    meta: [
      { title: (params.component === 'Foundations' ? 'Temeller' : params.component) + ' · Defter UI' },
    ],
  }),
}
