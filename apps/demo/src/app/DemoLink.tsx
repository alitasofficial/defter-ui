import { demoUrl, isDemoPath } from '../domain/navigation'
import { Link } from '@defter/ui'
import type { ReactNode } from 'react'

// Historical entries still contribute to balances even when their page is outside the demo.
export default function DemoLink({ path, children }: { path?: string; children: ReactNode }) {
  return path && isDemoPath(path) ? <Link href={demoUrl(path)}>{children}</Link> : <>{children}</>
}
