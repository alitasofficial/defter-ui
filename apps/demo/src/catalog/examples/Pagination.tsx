import { Pagination, type PageSize } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  const [page, setPage] = useState(1)
  const [size, setSize] = useState<PageSize>(25)
  return (
    <Pagination
      page={page}
      total={128}
      size={size}
      onChange={setPage}
      onSizeChange={(next) => {
        setSize(next)
        setPage(1)
      }}
    />
  )
}
