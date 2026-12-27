import { useState, useEffect } from 'react'
import { Button, Toast } from '../../components'

export default function Example() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle')
  const loading = status === 'loading'
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setStatus('done'), 1600)
    return () => clearTimeout(timer)
  }, [loading])
  return (
    <>
      <Button icon="refresh-cw" variant="primary" loading={loading} onClick={() => setStatus('loading')}>
        {loading ? 'Yükleniyor…' : 'Verileri yenile'}
      </Button>
      {status === 'done' && <Toast onClose={() => setStatus('idle')}>Örnek liste yenilendi.</Toast>}
    </>
  )
}
