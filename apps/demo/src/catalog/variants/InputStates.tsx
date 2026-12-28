import { Grid, Input } from '@defter/ui'
export default function Example() {
  return (
    <Grid variant="fields" className="full">
      <Input label="Net tutar" defaultValue="950,00" hint="KDV hariç" inputMode="decimal" />
      <Input label="Referans" required error="Referans girin." />
      <Input label="Şirket" value="YALÇINLAR" readOnly />
      <Input label="Kur" disabled value="1,0000" />
    </Grid>
  )
}
