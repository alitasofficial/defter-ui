import type { ReactNode } from 'react'
import { isDemoPath } from '../domain/navigation'

// Historical entries still contribute to balances even when their page is outside the demo.
export default function DemoLink({ path, children }: { path?: string; children: ReactNode }) {
  return path && isDemoPath(path) ? <a href={'#' + path}>{children}</a> : <>{children}</>
}
