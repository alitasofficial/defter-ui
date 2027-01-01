import { useState } from 'react'
import { Pagination, Stack, type PageSize } from '@defter/ui'

const folders = ['Arşiv', 'Belgeler', 'Çizimler', 'Görseller', 'Notlar', 'Planlar', 'Şablonlar']

export default function Example() {
  const [page, setPage] = useState(1)
  const [size, setSize] = useState<PageSize>(3)
  const limit = size === 'all' ? folders.length : size
  const start = (page - 1) * limit

  return (
    <Stack>
      <span>{folders.slice(start, start + limit).join(' · ')}</span>
      <Pagination
        page={page}
        total={folders.length}
        size={size}
        sizes={[3, 5]}
        onChange={setPage}
        onSizeChange={(next) => {
          setSize(next)
          setPage(1)
        }}
      />
    </Stack>
  )
}
