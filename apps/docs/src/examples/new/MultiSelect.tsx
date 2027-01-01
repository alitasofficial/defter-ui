import { useState } from 'react'
import { MultiSelect } from '@defter/ui'
export default function Example(){
 const [ids,setIds]=useState(['a','c'])
 return <MultiSelect name="department" label="Birimler" options={[['a','İstanbul'],['b','İzmir'],['c','Ankara'],['d','Çanakkale']]}
 value={ids} onChange={setIds} placeholder="Birim ara…"/>
}
