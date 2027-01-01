import { DataTable } from '@defter/ui'

const folders = [
  { name: 'Notlar', files: 7 },
  { name: 'Görseller', files: 12 },
  { name: 'Çizimler', files: 5 },
  { name: 'Şablonlar', files: 2 },
  { name: 'Taslaklar', files: 4 },
]

export default function Example() {
  return (
    <DataTable
      label="Klasörler"
      rows={folders}
      rowKey={(row) => row.name}
      pageSize={3}
      selectable
      columns={[
        { id: 'name', label: 'Klasör', get: (row) => row.name },
        {
          id: 'files',
          label: 'Dosya sayısı',
          numeric: true,
          get: (row) => row.files,
          summary: (rows) => rows.reduce((sum, row) => sum + row.files, 0),
        },
      ]}
    />
  )
}
