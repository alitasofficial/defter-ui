import { lazy, Suspense } from 'react'
import { EmptyState, LinkButton } from '../components'
import { paperReports, previewRoutes } from '../domain/modules.json'
import { catalog, tableKeys, advanced, directConfig, reportKeys } from '../domain/navigation'
import Summary from '../pages/Summary'
import Register, { LineList } from '../records/Register'
import SimpleForm from '../records/SimpleForm'
import { useDemo } from './Demo'

const Library = lazy(() => import('../library/Library'))
const Admin = lazy(() => import('../pages/Admin'))
const Modules = lazy(() => import('../pages/Modules'))
const RecordDetail = lazy(() => import('../records/RecordDetail'))
const DocumentEditor = lazy(() => import('../documents/DocumentEditor'))
const InventoryReports = lazy(() => import('../reports/InventoryReports'))
const PaperReports = lazy(() => import('../reports/PaperReports'))
const Reports = lazy(() => import('../reports/Reports'))
const Settings = lazy(() => import('../settings/Settings'))
const Timber = lazy(() => import('../operations/Timber'))
const Papers = lazy(() => import('../operations/Papers'))
const TradeForm = lazy(() => import('../operations/TradeForm'))
const PackingList = lazy(() =>
  import('../operations/TradeForm').then(({ PackingList }) => ({ default: PackingList })),
)
const ContactMoves = lazy(() => import('../operations/ContactMoves'))
const Stock = lazy(() => import('../operations/Stock'))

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
          record={{ paperMode: 'Çek', fromPapers: true }}
        />
      )
    return <Papers record={record} />
  }
  if (['stock-counts', 'stock-adjustments'].includes(key) && (writing || action === 'view'))
    return <Stock record={record || draft} />
  if (record && (action === 'view' || record.paperIds)) return <RecordDetail table={key} row={record} />
  if (key === 'contact-moves' && (writing || action === 'virman'))
    return <ContactMoves record={record} />
  if (action === 'lines') return <LineList table={key} />
  if (!writing) return <Register table={key} />
  if (['vehicles', 'shipments', 'expenses', 'party-movements', 'account-movements'].includes(key))
    return <TradeForm record={record || draft} />
  if (advanced.includes(key)) return <DocumentEditor table={key} record={record || draft} />
  return <SimpleForm table={key} record={record || draft} />
}
function Page() {
  const {
    route: { key },
  } = useDemo()
  if (key === 'summary-view') return <Summary />
  if (key === 'komponentler') return <Library />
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
  if (['timber', 'timber-drivers', 'timber-sellers'].includes(key)) return <Timber />
  if (key === 'packing-list') return <PackingList />
  if (tableKeys.includes(key)) return <RegisterPage />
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
