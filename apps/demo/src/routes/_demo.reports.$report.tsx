import { createFileRoute, notFound } from '@tanstack/react-router'
import { paperReports } from '../domain/modules.json'
import Reports from '../features/reports/Reports'
import PaperReports from '../features/reports/PaperReports'
import InventoryReports from '../features/reports/InventoryReports'

export const Route = createFileRoute('/_demo/reports/$report')({
  beforeLoad: async ({ params }) => {
    const { demoReports } = await import('../domain/navigation')
    if (!demoReports.has(params.report)) throw notFound()
  },
  component: Report,
})

function Report() {
  const { report } = Route.useParams()
  if (Object.hasOwn(paperReports, report)) return <PaperReports />
  if (['period-overview', 'product-monthly', 'stock-ledger'].includes(report))
    return <InventoryReports />
  return <Reports />
}
