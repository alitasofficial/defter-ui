import { createFileRoute } from '@tanstack/react-router'
import Modules from '../features/pages/Modules'

export const Route = createFileRoute('/_demo/modules')({
  validateSearch: (search: Record<string, unknown>): { tab?: 'order' } =>
    search.tab === 'order' ? { tab: 'order' } : {},
  component: ModulesPage,
})

function ModulesPage() {
  const { tab } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <Modules
      tab={tab ?? 'choose'}
      onTabChange={(next) =>
        void navigate({
          search: (previous) => ({ ...previous, tab: next === 'order' ? 'order' : undefined }),
          state: true, // Keep the same formKey when opening Modüller from global search.
          replace: true,
          resetScroll: false,
        })
      }
    />
  )
}
