import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDefter } from '../provider.js'
import { Button } from './primitives.js'
import { Modal } from './overlays.js'
import { Textarea } from './fields.js'

interface CopyButtonProps {
  text: string | (() => string)
  label?: string
  disabled?: boolean
}

export function CopyButton(props: CopyButtonProps) {
  return <ScopedCopyButton {...props} />
}

function content(text: CopyButtonProps['text']) {
  return typeof text === 'function' ? text() : text
}

interface Attempt {
  text: string
  scope?: string
}

/** A table can change row/column identities without changing the resulting text. */
export function ScopedCopyButton({
  text,
  label,
  disabled = false,
  scope,
  onAttempt,
}: CopyButtonProps & { scope?: () => string; onAttempt?: () => void }) {
  const { t } = useDefter()
  const [status, setStatus] = useState<'idle' | 'done' | Attempt>('idle')
  const active = useRef<Attempt | null>(null)
  const manual = typeof status === 'object'

  function reset() {
    active.current = null
    setStatus('idle')
  }
  useLayoutEffect(() => {
    const attempt = active.current
    if (attempt && (disabled || scope?.() !== attempt.scope || content(text) !== attempt.text)) reset()
  }, [disabled, scope, text])

  useEffect(() => {
    if (status !== 'done') return
    const timer = setTimeout(() => setStatus('idle'), 1800)
    return () => clearTimeout(timer)
  }, [status])
  async function copy() {
    const attempt = { text: content(text), scope: scope?.() }
    active.current = attempt
    onAttempt?.()
    try {
      await navigator.clipboard.writeText(attempt.text)
      if (active.current !== attempt) return
      active.current = null
      setStatus('done')
    } catch {
      if (active.current === attempt) setStatus(attempt)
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
        {status === 'done' ? t('copy.success', 'Kopyalandı') : (label ?? t('table.copy', 'Kopyala'))}
      </Button>
      <Modal open={manual} title={t('copy.text', 'Metni kopyala')} onClose={reset}>
        <Textarea
          label={t('copy.manual', 'Kopyalanacak metin')}
          value={manual ? status.text : ''}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      </Modal>
    </>
  )
}
