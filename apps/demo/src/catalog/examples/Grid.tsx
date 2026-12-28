import { Grid, Input } from '@defter/ui'

export default function Example() {
  return (
    <Grid variant="fields">
      <Input label="İl" defaultValue="Bursa" />
      <Input label="İlçe" defaultValue="Nilüfer" />
    </Grid>
  )
}
