import { createFileRoute } from '@tanstack/react-router'
import { catalogRoute } from '../catalog/navigation'
import Library from '../catalog/Library'

export const Route = createFileRoute('/components/$component/ozellikler')({
  ...catalogRoute,
  component: CatalogPage,
})

function CatalogPage() {
  const { component } = Route.useParams()
  const { ornek } = Route.useSearch()
  return <Library key={component} name={component} tab="ozellikler" example={ornek} />
}
