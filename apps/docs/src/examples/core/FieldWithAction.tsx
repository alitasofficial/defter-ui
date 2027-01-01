import { useRef, useState } from 'react'
import { Button, FieldWithAction } from '@defter/ui'

export default function Example() {
  const [code, setCode] = useState('PLN-12')
  const input = useRef<HTMLInputElement>(null)

  return (
    <FieldWithAction
      ref={input}
      label="Arama kodu"
      value={code}
      onChange={(e) => setCode(e.target.value)}
      action={
        <Button
          disabled={!code}
          onClick={() => {
            setCode('')
            input.current?.focus()
          }}
        >
          Temizle
        </Button>
      }
    />
  )
}
