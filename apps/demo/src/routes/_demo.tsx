import { createFileRoute, Outlet } from '@tanstack/react-router'
import { DemoProvider, useDemo } from '../app/Demo'
import Shell from '../app/Shell'

export const Route = createFileRoute('/_demo')({
  ssr: false,
  component: DemoLayout,
})

function DemoLayout() {
  return (
    <DemoProvider>
      <DemoPages />
    </DemoProvider>
  )
}

function DemoPages() {
  const { company, revision } = useDemo()
  return (
    <Shell>
      <Outlet key={company.id + revision} />
    </Shell>
  )
}
