import { Button, Toast, Stack, useToastQueue } from '@defter/ui'

export default function Example() {
  const { id, toast, push, pending } = useToastQueue()
  return (
    <Stack variant="actions">
      <Button icon="bookmark" onClick={() => push('Not sabitlendi.')}>
        Notu sabitle
      </Button>
      <Button
        onClick={() => push('Belge kaydedilemedi. Bağlantıyı kontrol edin.', { priority: 'critical' })}
      >
        Hata örneği
      </Button>
      <span>Kuyruk: {pending}</span>
      {toast && <Toast key={id} {...toast} />}
    </Stack>
  )
}
