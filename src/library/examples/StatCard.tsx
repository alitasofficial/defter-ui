import { StatCard } from '../../components'

export default function Example() {
  return (
    <div className="cards">
      <StatCard label="Toplam" value="40.058,40 ₺" />
      <StatCard label="Açık bakiye" value="18.240,00 ₺" href="/#sales-invoices" />
    </div>
  )
}
