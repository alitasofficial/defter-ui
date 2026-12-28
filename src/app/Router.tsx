import { lazy, Suspense } from 'react'
import { EmptyState, LinkButton } from '../components'
import { paperReports, previewRoutes } from '../domain/modules.json'
import { catalog, demoTables, advanced, directConfig, reportKeys } from '../domain/navigation'
import Summary from '../pages/Summary'
import Register, { LineList } from '../records/Register'
import SimpleForm from '../records/SimpleForm'
import { useDemo } from './Demo'

const Admin = lazy(() => import('../pages/Admin'))
const Modules = lazy(() => import('../pages/Modules'))
const RecordDetail = lazy(() => import('../records/RecordDetail'))
const DocumentEditor = lazy(() => import('../documents/DocumentEditor'))
const InventoryReports = lazy(() => import('../reports/InventoryReports'))
const PaperReports = lazy(() => import('../reports/PaperReports'))
const Reports = lazy(() => import('../reports/Reports'))
const Settings = lazy(() => import('../settings/Settings'))
const Papers = lazy(() => import('../operations/Papers'))
const ContactMoves = lazy(() => import('../operations/ContactMoves'))

function RegisterPage() {
  const {
    route: { key, action, id },
    get,
    draft,
  } = useDemo()
  const record = get(key, id)
  const writing = action === 'edit' || action === 'new'
  if ((action === 'view' || action === 'edit') && !record)
    return (
      <EmptyState
        title="Bu kayıt bulunamadı."
        action={<LinkButton href={'#' + key}>Listeye dön</LinkButton>}
      />
    )
  if (key === 'papers') {
    if (['new', 'out'].includes(action))
      return (
        <DocumentEditor
          table={action === 'new' ? 'receipts' : 'payments'}
          record={{ paperMode: 'Çek', ...draft, fromPapers: true }}
        />
      )
    return <Papers record={record} />
  }
  if (record && (action === 'view' || record.paperIds)) return <RecordDetail table={key} row={record} />
  if (key === 'contact-moves' && (writing || action === 'virman'))
    return <ContactMoves record={record} />
  if (action === 'lines') return <LineList table={key} />
  if (!writing) return <Register table={key} />
  if (advanced.includes(key)) return <DocumentEditor table={key} record={record || draft} />
  return <SimpleForm table={key} record={record || draft} />
}
function Page() {
  const {
    route: { key },
  } = useDemo()
  if (key === 'summary-view') return <Summary />
  if (key === 'tabs-form') return <Modules />
  if (
    [
      'businesses',
      'users',
      'emails',
      'history',
      'help',
      'user-permissions',
      'user-permissions-form',
    ].includes(key)
  )
    return <Admin />
  if (['reports', 'transactions', 'contact-statement', 'fx-balances', ...reportKeys].includes(key))
    return <Reports />
  if (['period-overview', 'product-monthly', 'stock-ledger'].includes(key)) return <InventoryReports />
  if (Object.hasOwn(paperReports, key)) return <PaperReports />
  if (demoTables.includes(key)) return <RegisterPage />
  if (Object.hasOwn(catalog, key) || Object.hasOwn(previewRoutes, key) || directConfig.includes(key))
    return <Settings />
  return (
    <EmptyState
      title="Sayfa bulunamadı"
      action={<LinkButton href="#summary-view">Özete dön</LinkButton>}
    />
  )
}
export default function Router() {
  const { revision, company } = useDemo()
  return (
    <Suspense fallback={<p role="status">Yükleniyor…</p>}>
      <Page key={company.id + revision} />
    </Suspense>
  )
}
