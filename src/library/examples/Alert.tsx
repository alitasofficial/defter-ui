import { Alert } from '../../components'

export default function Example() {
  return (
    <div>
      <Alert tone="success">Kart kaydedildi.</Alert>
      <Alert tone="warning">Faturanın vadesi yarın doluyor.</Alert>
      <Alert tone="danger">Bu dönem kilitli.</Alert>
    </div>
  )
}
