import { Grid, StatCard } from '@defter/ui'

export default function Example() {
  return (
    <Grid variant="stats">
      <StatCard label="Toplam" value="40.058,40 ₺" />
      <StatCard label="Açık bakiye" value="18.240,00 ₺" href="/sales-invoices" />
    </Grid>
  )
}
