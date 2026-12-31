import { useEffect, useState } from 'react'
import { Button } from './primitives.js'
import { Modal } from './overlays.js'
import { Textarea } from './fields.js'

export function CopyButton({
  text,
  label = 'Kopyala',
  disabled = false,
}: {
  text: string | (() => string)
  label?: string
  disabled?: boolean
}) {
  const [status, setStatus] = useState<'idle' | 'done' | 'manual'>('idle')
  useEffect(() => {
    if (status !== 'done') return
    const timer = setTimeout(() => setStatus('idle'), 1800)
    return () => clearTimeout(timer)
  }, [status])
  const content = () => (typeof text === 'function' ? text() : text)
  async function copy() {
    try {
      await navigator.clipboard.writeText(content())
      setStatus('done')
    } catch {
      setStatus('manual')
    }
  }
  return (
    <>
      <Button
        icon={status === 'done' ? 'check' : 'copy'}
        size="small"
        disabled={disabled}
        onClick={copy}
        aria-live="polite"
      >
        {status === 'done' ? 'Kopyalandı' : label}
      </Button>
      <Modal open={status === 'manual'} title="Metni kopyala" onClose={() => setStatus('idle')}>
        <Textarea
          label="Kopyalanacak metin"
          value={status === 'manual' ? content() : ''}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      </Modal>
    </>
  )
}
