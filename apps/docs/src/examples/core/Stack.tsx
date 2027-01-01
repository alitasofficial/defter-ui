import { useState } from 'react'
import { Button, Stack } from '@defter/ui'

export default function Example() {
  const [step, setStep] = useState(1)

  return (
    <Stack>
      <output>Adım {step} / 3</output>
      <Stack variant="actions">
        <Button disabled={step === 1} onClick={() => setStep(step - 1)}>
          Önceki
        </Button>
        <Button variant="primary" disabled={step === 3} onClick={() => setStep(step + 1)}>
          Sonraki
        </Button>
      </Stack>
    </Stack>
  )
}
