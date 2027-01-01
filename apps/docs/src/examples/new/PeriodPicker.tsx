import { useState } from 'react'
import { PeriodPicker, Stack, type Period } from '@defter/ui'
export default function Example(){
 const [period,select]=useState<Period|null>(null)
 return <Stack>
 <PeriodPicker label="Rapor dönemi" name="period" year={2027} value={period?.id??''}
 periods={[{id:'fy27',label:'Mali yıl 2027',from:'2027-04-01',to:'2028-03-31'}]}
 onChange={(_,selected)=>select(selected)}/>
 <output>{period?period.from+' → '+period.to:'Aralık seçilmedi'}</output>
 </Stack>
}
