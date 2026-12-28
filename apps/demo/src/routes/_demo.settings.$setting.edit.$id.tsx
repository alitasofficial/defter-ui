import { createFileRoute, notFound } from '@tanstack/react-router'
import Settings from '../features/settings/Settings'

export const Route = createFileRoute('/_demo/settings/$setting/edit/$id')({
  beforeLoad: async ({ params }) => {
    const { isSetting } = await import('../domain/navigation')
    if (!isSetting(params.setting)) throw notFound()
  },
  component: Settings,
})
