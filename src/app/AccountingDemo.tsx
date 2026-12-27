import { DemoProvider } from './Demo'
import Shell from './Shell'
import Router from './Router'

export default function AccountingDemo() {
  return (
    <DemoProvider>
      <Shell>
        <Router />
      </Shell>
    </DemoProvider>
  )
}
