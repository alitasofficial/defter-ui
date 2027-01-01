import { useRef, useState } from 'react'
import { EditableRows, Grid, Input } from '@defter/ui'

export default function Example() {
  const nextId = useRef(2)
  const [rows, setRows] = useState([{ id: 1, title: 'Gündem', tag: 'Toplantı' }])

  return (
    <EditableRows
      label="Notlar"
      rows={rows}
      rowKey={(row) => row.id}
      createRow={() => ({ id: nextId.current++, title: '', tag: '' })}
      onChange={setRows}
      minRows={1}
      maxRows={6}
      enterNavigation
      columns={[
        { key: 'title', paste: (row, title) => ({ ...row, title }) },
        { key: 'tag', paste: (row, tag) => ({ ...row, tag }) },
      ]}
      renderRow={(row, { update, cell }) => (
        <Grid variant="wrap">
          <Input
            {...cell('title')}
            label="Başlık"
            fieldWidth="small"
            value={row.title}
            onChange={(e) => update({ ...row, title: e.target.value })}
          />
          <Input
            {...cell('tag')}
            label="Etiket"
            fieldWidth="small"
            value={row.tag}
            onChange={(e) => update({ ...row, tag: e.target.value })}
          />
        </Grid>
      )}
    />
  )
}
