import { useState } from 'react'
import { Pagination } from '../../components'

export default function Example() {
  const [page, setPage] = useState(1)
  return <Pagination page={page} total={48} size={10} onChange={setPage} />
}
